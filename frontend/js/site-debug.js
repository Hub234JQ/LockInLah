/* ============================================================================
   LockInLah — Site Health & Debug Diagnostics (Analytics → Site Health tab)
   Captures live JS runtime errors, unhandled rejections, console.error calls,
   and runs one-click audits for modules, DOM/a11y, mobile overflow, storage
   quota, Service Worker, security, code health, and Worker/API reachability.
   ============================================================================ */
(() => {
  'use strict';

  const LOG_KEY = 'amlq-debug-log-v1';
  const VER_KEY = 'amlq-debug-log-ver';
  const MAX_LOGS = 60;

  // The app version these logs belong to. Errors from an older deployed version are
  // stale (the code that threw them has since been replaced), so we drop them on load.
  const appVer = () => (typeof APP_SHELL_VERSION !== 'undefined' ? String(APP_SHELL_VERSION) : typeof APP_VER !== 'undefined' ? APP_VER : (window.APP_VER || ''));

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function loadLogs() {
    try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch { return []; }
  }
  // Clear stale errors left over from a previous app version, so a new deploy starts clean.
  const STALE_MS = 3 * 60 * 60 * 1000;
  function pruneStaleVersion() {
    try {
      const v = appVer();
      const stored = v ? localStorage.getItem(VER_KEY) : null;
      if (v && stored !== v) {
        localStorage.removeItem(LOG_KEY);
        localStorage.setItem(VER_KEY, v);
        return;
      }
      const logs = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
      const now = Date.now();
      const fresh = logs.filter(e => e && e.ts && now - e.ts < STALE_MS);
      if (fresh.length !== logs.length) localStorage.setItem(LOG_KEY, JSON.stringify(fresh));
    } catch {}
  }
  pruneStaleVersion();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { pruneStaleVersion(); LOGS = loadLogs(); updateBadge(); }, { once: true });
  }
  let LOGS = loadLogs();
  function saveLogs() {
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(LOGS.slice(0, MAX_LOGS)));
      const v = appVer(); if (v) localStorage.setItem(VER_KEY, v);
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
      if (!el.isConnected || el.src !== url) return;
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
        view: typeof window.VIEW !== 'undefined' ? window.VIEW : '',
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
      if (other && retryOutside(e.target, url)) return;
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
    subTab: 'checks', // 'checks' | 'security' | 'code' | 'learn' | 'errors' | 'storage'
    errFilter: 'all', // 'all' | 'site' | 'outside'
    notice: '',
    deep: false, // false = plain English, true = technical detail
    openIds: new Set(),
    confirmClearKeys: false,
    savedKeys: [],
    codeStats: null
  };
  // Only the owner account may open or run this page. Other admins cannot.
  const isOwner = () => { try { return accountRole() === 'superadmin'; } catch { return false; } };

  const KNOWN_KEYS = {
    'amlq-gemini-key': { label: 'Gemini', kind: 'ai', provider: 'gemini', clearable: true },
    'amlq-openrouter-key': { label: 'OpenRouter', kind: 'ai', provider: 'openrouter', clearable: true },
    'amlq-openai-key': { label: 'ChatGPT (OpenAI)', kind: 'ai', provider: 'openai', clearable: true },
    'amlq-claude-key': { label: 'Claude', kind: 'ai', provider: 'claude', clearable: true },
    'amlq-mistral-key': { label: 'Mistral (unused)', kind: 'ai', provider: 'mistral', clearable: true, legacy: true },
    'amlq-cerebras-key': { label: 'Cerebras (unused)', kind: 'ai', provider: 'cerebras', clearable: true, legacy: true },
    'rq-music-youtube-key': { label: 'YouTube Music search', kind: 'other', provider: 'youtube', clearable: false }
  };

  function unwrapStored(raw) {
    if (!raw) return '';
    try {
      const v = JSON.parse(raw);
      return typeof v === 'string' ? v.trim() : raw.trim();
    } catch {
      return raw.trim();
    }
  }

  // Detect saved API keys in localStorage without ever reading/storing/exporting the secret values.
  function findSavedKeys(publicFbKey = '') {
    const found = [];
    const seen = new Set();

    try {
      // 1. Check known app provider keys first (works even for key formats without sk-/AIza prefix).
      for (const [k, meta] of Object.entries(KNOWN_KEYS)) {
        const val = unwrapStored(localStorage.getItem(k) || '');
        if (val && val.length >= 8 && val !== publicFbKey) {
          seen.add(k);
          found.push({ storageKey: k, ...meta });
        }
      }

      // 2. Scan remaining localStorage entries for common cloud API key patterns.
      const keyPattern = /\b(sk-or-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9]{20,}|AIza[A-Za-z0-9_-]{30,})/g;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || seen.has(k) || k === LOG_KEY || /^firebase:/i.test(k)) continue;
        const raw = localStorage.getItem(k) || '';
        const matches = raw.match(keyPattern);
        if (!matches) continue;
        const nonPublic = matches.filter(m => !publicFbKey || m !== publicFbKey);
        if (!nonPublic.length) continue;
        const first = nonPublic[0];
        const label = first.startsWith('sk-or-') ? 'OpenRouter (custom)'
          : first.startsWith('sk-ant-') ? 'Claude (custom)'
          : first.startsWith('gsk_') ? 'Groq'
          : first.startsWith('AIza') ? 'Google / Gemini key'
          : 'OpenAI-style key';
        seen.add(k);
        found.push({ storageKey: k, label, kind: 'ai', provider: 'other', clearable: false });
      }
    } catch {}
    return found;
  }

  function splitHtmlParts(html) {
    const parts = [];
    const re = /^\/\*@file (frontend\/[a-z0-9/._-]+)\*\/\r?$/gm;
    let lastIdx = 0;
    let lastName = 'frontend/pages/whole-page/start.html';
    let m;
    while ((m = re.exec(html)) !== null) {
      const chunk = html.slice(lastIdx, m.index);
      if (chunk) parts.push({ file: lastName, text: chunk, bytes: chunk.length });
      lastName = m[1];
      lastIdx = re.lastIndex;
    }
    const tail = html.slice(lastIdx);
    if (tail) parts.push({ file: lastName, text: tail, bytes: tail.length });
    return parts;
  }

  const shortFile = f => String(f || '').replace(/^frontend\//, '');
  const isSaveRiskFile = f => /\/(account|settings|files|notes|tracker|projects)\//.test(f);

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

  function openAiSettings(preferLmStudio = false) {
    try {
      if (typeof ls !== 'undefined' && typeof ls.set === 'function') ls.set('amlq-settab', 'ai');
      else localStorage.setItem('amlq-settab', JSON.stringify('ai'));
      const openFn = typeof window.openNavPage === 'function' ? () => window.openNavPage('settings')
        : typeof window.settings === 'function' ? () => window.settings()
        : null;
      if (!openFn) return false;
      openFn();
      const aiTab = document.querySelector('[data-settab="ai"]');
      if (aiTab && aiTab.getAttribute('aria-selected') !== 'true') aiTab.click();
      if (preferLmStudio) {
        setTimeout(() => { document.querySelector('[data-prov="lmstudio"]')?.click(); }, 0);
      }
      return true;
    } catch {}
    return false;
  }

  function clearCloudAiKeys() {
    const clearable = STATE.savedKeys.filter(k => k.clearable);
    if (!clearable.length) return 0;
    let removed = 0;
    for (const item of clearable) {
      try {
        if (typeof ls !== 'undefined' && typeof ls.del === 'function') ls.del(item.storageKey);
        else localStorage.removeItem(item.storageKey);
        removed++;
      } catch {}
    }
    try { if (typeof setAI === 'function') setAI(); } catch {}
    return removed;
  }

  const PROJECT_DB = 'https://firestore.googleapis.com/v1/projects/revision-quiz-aab03/databases/(default)/documents/';
  const REPO_API = 'https://api.github.com/repos/Hub234JQ/LockInLah/';
  const getJson = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); };

  /* Security and code checks. Each one is measured now, on this page; anything that cannot be measured says so ('skip'). */
  async function auditSafety(guard, online) {
    // 1. Can a stranger read private data? Ask the database with no sign-in at all.
    if (online) {
      const names = ['admins', 'members', 'feedback', 'users'];
      const got = await Promise.all(names.map(n => fetch(PROJECT_DB + n + '?pageSize=1', { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(r => r.status, () => 0)));
      const open = names.filter((n, i) => got[i] === 200), full = got.includes(429), blocked = got.every(c => c === 401 || c === 403);
      const tech = 'Unsigned REST reads: ' + names.map((n, i) => `${n} ${got[i] || 'no reply'}`).join(', ') + '. 403 means firestore.rules refused it.';
      guard('security', 'Private data is locked', open.length ? 'fail' : blocked ? 'ok' : 'skip',
        open.length ? `A stranger can read: ${open.join(', ')}.` : blocked ? 'A stranger who is not signed in cannot read the lists of admins, members, feedback or users.' : full ? 'Could not test, because today’s free database limit is used up.' : 'Could not test. The database did not answer clearly.',
        { id: 'sec-db-lock', tech, fix: open.length ? 'Publish the latest firestore.rules in Firebase Console → Firestore → Rules.' : '', prevent: 'After changing firestore.rules, publish them and run this check again.' });
      guard('site', 'Daily database limit', full ? 'fail' : got.some(Boolean) ? 'ok' : 'skip', full ? 'Used up. Sign-in checks, sync and leaderboards wait until about 4 pm Singapore time.' : got.some(Boolean) ? 'Not used up.' : 'Could not test.',
        { id: 'site-db-quota', tech: 'HTTP 429 RESOURCE_EXHAUSTED from Firestore. The free allowance is 50,000 reads a day and resets at midnight Pacific time.', prevent: 'Read only what changed, and close extra tabs of the site.' });
    } else guard('security', 'Private data is locked', 'skip', 'Could not test while offline.', { id: 'sec-db-lock' });

    // 2. Automatic tests on GitHub
    try {
      const runs = (await getJson(REPO_API + 'actions/runs?branch=main&per_page=20')).workflow_runs || [];
      const last = part => runs.find(r => r.name.startsWith(part) && r.status === 'completed');
      const say = (id, area, part, name, good, bad, prevent) => {
        const r = last(part);
        guard(area, name, !r ? 'skip' : r.conclusion === 'success' ? 'ok' : 'fail', !r ? 'No finished run found.' : r.conclusion === 'success' ? good : bad,
          { id, tech: r ? `${r.name}: ${r.conclusion}, ${new Date(r.created_at).toLocaleString()}, commit ${r.head_sha.slice(0, 7)}` : '', link: r?.html_url, prevent });
      };
      say('sec-gh-scan', 'security', 'Security Scan', 'Security scan', 'GitHub’s latest scan run for leaked keys and unsafe code finished without failing.', 'The latest scan run failed. Open it to see why.', 'Read the result after each upload. Never paste a key into the code.');
      say('code-gh-tests', 'code', 'Tests', 'Automatic tests', 'The latest tests passed.', 'The latest tests failed. Open them to see which one.', 'Fix a failed test before adding anything new.');
    } catch (e) {
      guard('security', 'Security scan', 'skip', 'Could not reach GitHub.', { id: 'sec-gh-scan', tech: String(e.message || e) });
      guard('code', 'Automatic tests', 'skip', 'Could not reach GitHub.', { id: 'code-gh-tests', tech: String(e.message || e) });
    }

    // 3. The page file itself
    let html = '';
    try { const r = await fetch('./index.html', { cache: 'force-cache', signal: AbortSignal.timeout(15000) }); if (r.ok) html = await r.text(); } catch {}
    const nav = performance.getEntriesByType?.('navigation')?.[0];
    if (html) {
      const keys = [['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}/], ['AI key', /\bsk-[A-Za-z0-9_-]{24,}/], ['Groq key', /\bgsk_[A-Za-z0-9]{30,}/], ['Slack token', /\bxox[bap]-[A-Za-z0-9-]{20,}/], ['AWS key', /\bAKIA[A-Z0-9]{16}\b/]].filter(([, re]) => re.test(html)).map(([n]) => n);
      guard('security', 'No secret keys in the page', keys.length ? 'fail' : 'ok', keys.length ? `Looks like a ${keys.join(', ')} is in the page. Everyone can read it.` : 'No known kind of secret key was found in the main page.',
        { id: 'sec-inline-keys', tech: 'Pattern scan of index.html only. The Firebase web key (AIza…) is meant to be public; firestore.rules protects the data.', fix: keys.length ? 'Cancel that key where it was made, make a new one, and keep it out of the code.' : '', prevent: 'Keep keys on the server (Cloudflare Worker secrets), never in the page.' });

      const mb = html.length / 1048576;
      const lines = html.split('\n').length;
      const parts = splitHtmlParts(html);
      const isModular = parts.length > 1;
      const transferKB = nav && nav.transferSize > 0 ? Math.round(nav.transferSize / 1024) : 0;
      const largestParts = [...parts].sort((a, b) => b.bytes - a.bytes).slice(0, 5);
      const sepFiles = [...document.scripts].filter(x => x.src && new URL(x.src).host === location.host).length;

      // Empty catch breakdown per @file source module
      const catchByFile = parts.map(p => ({
        file: p.file,
        count: (p.text.match(/catch\s*(\(\w*\))?\s*\{\s*\}/g) || []).length,
        saveRisk: isSaveRiskFile(p.file)
      })).filter(x => x.count > 0).sort((a, b) => b.count - a.count);
      const empty = catchByFile.reduce((sum, x) => sum + x.count, 0) || (html.match(/catch\s*(\(\w*\))?\s*\{\s*\}/g) || []).length;
      const saveCatches = catchByFile.filter(x => x.saveRisk).reduce((sum, x) => sum + x.count, 0);
      const helperCatches = Math.max(0, empty - saveCatches);
      const topCatchFiles = catchByFile.slice(0, 5);

      STATE.codeStats = { mb, lines, partsCount: parts.length, transferKB, largestParts, empty, saveCatches, helperCatches, topCatchFiles };

      const sizeExtraHtml = isModular ? `
        <div class="sdx-subbox">
          <div class="sdx-subhead"><b>Largest parts bundled into index.html</b><span class="mut">${parts.length} files in frontend/</span></div>
          <ul class="sdx-mini-list">${largestParts.map(p => `<li><code>${esc(shortFile(p.file))}</code><span>${(p.bytes / 1024).toFixed(0)} KB</span></li>`).join('')}</ul>
        </div>` : '';

      guard('code', 'Size of the main file', mb > 1.5 ? 'warn' : 'ok',
        isModular
          ? `${mb.toFixed(1)} MB (${lines.toLocaleString()} lines), built from ${parts.length} modular files in frontend/ for offline GitHub Pages.${transferKB ? ` ~${transferKB} KB over the network.` : ''}`
          : `${mb.toFixed(1)} MB in one file, about ${lines.toLocaleString()} lines.`,
        {
          id: 'code-main-size',
          why: isModular
            ? `Your code is already split into ${parts.length} small files under frontend/, so editing features does not clash. tools/site.mjs bundles them into index.html so GitHub Pages and the offline service worker can cache the core app in one step.`
            : 'Everything lives in one HTML file, which takes longer for phones to download and parse.',
          fix: mb > 1.5
            ? 'What actually matters for phone speed is first-load parse size: keep moving big, rarely-opened features into lazy-loaded frontend/js/ scripts that load only when their tab opens.'
            : '',
          prevent: 'Put new standalone features in frontend/js/ and load them on demand.',
          extraHtml: sizeExtraHtml,
          tech: `index.html: ${mb.toFixed(2)} MB uncompressed (${lines.toLocaleString()} lines) · ${parts.length} @file parts via tools/site.mjs · ${sepFiles} separate frontend/js/ script(s)${transferKB ? ` · transferSize ${transferKB} KB` : ' · served from cache or local'}.`,
          exportLines: isModular ? largestParts.map(p => `  - \`${p.file}\`: ${(p.bytes / 1024).toFixed(1)} KB`) : []
        });

      const catchExtraHtml = topCatchFiles.length ? `
        <div class="sdx-subbox">
          <div class="sdx-subhead"><b>Top files with silent catch blocks</b><span class="mut">${saveCatches} saving/sync · ${helperCatches} UI/helper</span></div>
          <ul class="sdx-mini-list">${topCatchFiles.map(x => `<li><code>${esc(shortFile(x.file))}</code><span class="sdx-mini-right">${x.saveRisk ? '<span class="sdx-pill warn">Saving/sync</span>' : '<span class="sdx-pill">UI/helper</span>'}<b>${x.count}</b></span></li>`).join('')}</ul>
        </div>` : '';

      guard('code', 'Hidden errors', empty > 60 ? 'warn' : 'ok',
        isModular && catchByFile.length
          ? `${empty} places catch errors quietly (${saveCatches} in saving/sync/files, ${helperCatches} in UI & media helpers).`
          : `${empty} places ignore an error without saying anything.`,
        {
          id: 'code-hidden-errors',
          why: 'Most empty catch {} blocks are harmless fallbacks (like optional sound, focus, or storage reads). The ones that matter are in saving, sync, or file code where a silent failure could hide lost work.',
          fix: empty > 60
            ? (saveCatches
              ? `Focus on the ${saveCatches} silent catches in saving, sync, and file modules first—show a short message when a save or sync fails.`
              : 'Show a message when saving or syncing fails; optional UI/audio fallbacks can stay quiet.')
            : '',
          prevent: 'When saving or syncing fails, always tell the user instead of using an empty catch {}.',
          extraHtml: catchExtraHtml,
          actions: topCatchFiles.length ? [{ act: 'copy-hidden-errors', label: 'Copy file breakdown', kind: 'alt' }] : [],
          tech: `${empty} empty catch blocks across ${catchByFile.length} file(s) in index.html (${saveCatches} in account/settings/files/notes/tracker/projects, ${helperCatches} elsewhere). Top: ${topCatchFiles.map(x => `${shortFile(x.file)} (${x.count})`).join(', ')}.`,
          exportLines: topCatchFiles.map(x => `  - \`${x.file}\`: ${x.count} (${x.saveRisk ? 'saving/sync/files' : 'UI/helper'})`)
        });
    } else {
      STATE.codeStats = null;
      guard('security', 'No secret keys in the page', 'skip', 'Could not read the page file.', { id: 'sec-inline-keys' });
      guard('code', 'Size of the main file', 'skip', 'Could not read the page file.', { id: 'code-main-size' });
    }

    // 4. Browser protections
    guard('security', 'Safe connection', location.protocol === 'https:' ? 'ok' : 'warn', location.protocol === 'https:' ? 'Everything between the user and the site is encrypted.' : 'This copy is not on https.', { id: 'sec-https', tech: `${location.protocol} · secure context: ${window.isSecureContext}`, prevent: 'GitHub Pages does this for you. Keep “Enforce HTTPS” on.' });
    const csp = !!document.querySelector('meta[http-equiv="Content-Security-Policy" i]');
    guard('security', 'Browser safety rules', csp ? 'ok' : 'warn', csp ? 'The browser blocks plug-ins, forms that send to other websites, and changes to where links point. It does not limit which websites can run code.' : 'The browser safety rules are missing from the page.', { id: 'sec-csp', tech: csp ? 'Content-Security-Policy: object-src, base-uri and form-action. No script-src, because the page has one large inline script and people add their own servers.' : 'No Content-Security-Policy meta tag.', fix: csp ? '' : 'Put the Content-Security-Policy line back in frontend/pages/whole-page/start.html.', prevent: 'Clean every piece of text before showing it, and keep the Hacker checks tab green.' });
    const outsideScripts = [...document.scripts].filter(x => x.src && new URL(x.src).host !== location.host), loose = outsideScripts.filter(x => !x.integrity);
    guard('security', 'Code from other websites', loose.length ? 'warn' : 'ok', !outsideScripts.length ? 'No script tags from other websites are on this page right now.' : loose.length ? `${loose.length} of ${outsideScripts.length} outside scripts are not checked for changes.` : `All ${outsideScripts.length} outside scripts are checked for changes.`,
      { id: 'sec-sri', tech: (loose.length ? 'Missing integrity: ' + [...new Set(loose.map(x => new URL(x.src).host))].join(', ') + '. ' : '') + 'Tools loaded with import(), such as Firebase and PDF.js, cannot be checked here. They use fixed versions.', fix: loose.length ? 'Add an integrity code to those scripts, or keep a copy in frontend/js/.' : '', prevent: 'Always use a fixed version number, never “latest”.' });

    // 5. Saved AI keys on this device
    const publicFbKey = html ? (html.match(/apiKey\s*:\s*['"](AIza[A-Za-z0-9_-]{30,})['"]/)?.[1] || '') : '';
    const savedKeys = findSavedKeys(publicFbKey);
    STATE.savedKeys = savedKeys;
    const lmsModel = unwrapStored(localStorage.getItem('rq-lmstudio-model') || '');
    const lmsSelected = unwrapStored(localStorage.getItem('rq-lmstudio-selected') || '') === 'true' || localStorage.getItem('rq-lmstudio-selected') === 'true';
    const activeProv = lmsSelected && lmsModel ? 'lmstudio' : '';
    const canUseLms = !!(lmsModel || window.aiServer || !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || ''));
    const provLabels = savedKeys.map(k => k.label);
    guard('security', 'AI keys saved on this device', savedKeys.length ? 'warn' : 'ok',
      savedKeys.length
        ? `${savedKeys.length} key${savedKeys.length === 1 ? '' : 's'} saved here (${provLabels.join(', ')}). Fine on your own device; remove on shared computers.`
        : 'No cloud AI keys are saved in this browser.',
      {
        id: 'sec-saved-keys',
        why: savedKeys.length
          ? 'Browser localStorage is readable by anyone with access to this browser profile. On your personal laptop with spending limits set, this is normal for client-side AI.'
          : 'No cloud keys are stored in localStorage on this browser.',
        fix: savedKeys.length
          ? 'Open Settings → AI to review or remove unused keys, set a usage/spending cap on each provider, or switch to local LM Studio on your laptop so no cloud keys are needed.'
          : '',
        prevent: 'Use local LM Studio when possible, and clear keys or sign out on shared computers.',
        buildExtra: () => savedKeys.length ? `
          <div class="sdx-subbox">
            <div class="sdx-subhead"><b>Saved in this browser</b><span class="mut">Key values are never shown or exported</span></div>
            <div class="sdx-pills">${savedKeys.map(k => `<span class="sdx-pill${k.legacy ? '' : ' warn'}">${esc(k.label)}${STATE.deep ? ` <code>${esc(k.storageKey)}</code>` : ''}</span>`).join('')}</div>
            ${activeProv === 'lmstudio'
              ? '<p class="mut sdx-subnote">Active AI: <b>Local LM Studio</b> (uses no cloud key; saved cloud keys only act as backup).</p>'
              : canUseLms
                ? '<p class="mut sdx-subnote">Local <b>LM Studio</b> is available on this device if you want Revi to run with zero cloud keys.</p>'
                : ''}
          </div>` : '',
        buildActions: () => {
          const list = [];
          if (!savedKeys.length) return list;
          list.push({ act: 'open-ai-settings', label: 'Open Settings → AI', kind: 'primary' });
          if (canUseLms && activeProv !== 'lmstudio') list.push({ act: 'open-lmstudio', label: 'Switch to local LM Studio', kind: 'alt' });
          const clearable = savedKeys.filter(k => k.clearable);
          if (clearable.length) {
            if (STATE.confirmClearKeys) {
              list.push({ act: 'confirm-clear-keys', label: `Confirm clear (${clearable.map(k => k.label).join(', ')})`, kind: 'danger' });
              list.push({ act: 'cancel-clear-keys', label: 'Cancel', kind: 'alt' });
            } else {
              list.push({ act: 'arm-clear-keys', label: `Clear cloud key${clearable.length === 1 ? '' : 's'} (${clearable.length})`, kind: 'alt' });
            }
          }
          return list;
        },
        tech: savedKeys.length
          ? `Detected in localStorage keys: ${savedKeys.map(k => `${k.storageKey} (${k.label})`).join(', ')}. Secret values are never displayed or exported.`
          : 'Checked localStorage for known provider keys and sk-/gsk-/AIza patterns (excluding public Firebase web config).',
        exportLines: savedKeys.map(k => `  - ${k.label} (\`${k.storageKey}\`, value redacted)`)
      });

    const files = [...document.scripts].filter(x => x.src && new URL(x.src).host === location.host);
    guard('code', 'Features in their own files', files.length >= 8 ? 'ok' : 'warn', `${files.length} features have their own file, so one can be fixed without touching the others.`, { id: 'code-sep-files', tech: files.map(x => new URL(x.src).pathname.split('/').pop()).join(', '), prevent: 'One feature, one file.' });
    const ready = nav?.domContentLoadedEventEnd;
    if (ready) guard('code', 'Opening speed', ready < 3000 ? 'ok' : 'warn', `The page was ready in ${(ready / 1000).toFixed(1)} seconds on this device.`, { id: 'code-open-speed', tech: `domContentLoaded ${Math.round(ready)} ms. This one visit only; a first visit without saved files is slower.`, fix: ready < 3000 ? '' : 'Lazy-loading large pages into frontend/js/ helps the most.' });
  }

  // How the site is put together, and problems it has really had.
  const MAP = [
    ['Page bundle', 'Built from 200+ files in frontend/ for single-file offline caching.', 'tools/site.mjs sync → index.html'],
    ['Standalone features', 'Map, Pokémon, quizzes, analytics and more, one file each.', 'frontend/js/*.js, loaded with ?v= numbers'],
    ['Offline copy', 'Keeps the site opening fast, even with no internet.', 'sw.js service worker, app-shell cache'],
    ['Accounts & sync', 'Google sign-in and each person’s own synced data.', 'Firebase Auth + Firestore, guarded by firestore.rules'],
    ['Helper server', 'Fetches media and lookups a browser cannot fetch directly.', 'Cloudflare Worker, origin checks']
  ];
  const COMMON = [
    ['Sync stops for everyone', 'The free database allows a set number of reads each day. Reading everything on each visit uses it up.', 'Read only what changed. Keep logs and lists that can be fetched again out of sync.', 'Firestore 429 RESOURCE_EXHAUSTED'],
    ['People still see the old version', 'The phone keeps a saved copy of the site and shows that first.', 'Raise the version number with every upload.', 'APP_SHELL_VERSION in index.html must match shell-vNNN in sw.js, plus ?v= on changed js files'],
    ['Stuck on “Loading…”', 'One mistake at start-up stops everything after it.', 'Run the page check before uploading, then open the live site once.', 'node tests/check-index-html.mjs; a const read before its line runs throws'],
    ['Pictures or songs do not load', 'They come from other websites, which can be busy or gone.', 'Try again once, then show a backup.', 'Listed as “Other site” under Errors and not counted'],
    ['A secret key leaks', 'The code is public. A key typed into it can be copied within minutes.', 'Keep keys on the server. If one leaks, cancel it first and clean up after.', 'Gitleaks scan in security-scan.yml; old commits keep the key'],
    ['Someone types code as their name', 'Without cleaning, the page could run it for other people.', 'Clean all text people type before showing it.', 'Stored XSS; pass user text through esc() before innerHTML'],
    ['A button is hidden but still works', 'Hiding a page does not protect its data.', 'Lock the data in the database rules, not only on the page.', 'Client role checks can be edited; firestore.rules cannot'],
    ['Two people overwrite each other', 'Two AIs or people change the same file at once.', 'Get the latest version before uploading, and upload small changes.', 'git fetch, git rebase origin/main, then push']
  ];

  async function runAudit(onUpdate) {
    if (STATE.running || !isOwner()) return;
    STATE.running = true;
    STATE.confirmClearKeys = false;
    if (onUpdate) onUpdate();

    const checks = [];
    const add = (id, group, name, status, detail, fix = '', extra = {}) => {
      checks.push({ id, group, name, status, detail, fix, ...extra });
    };
    const guard = (area, name, status, detail, more = {}) => checks.push({ id: more.id || `${area}-${name}`, group: area === 'security' ? 'Security' : area === 'code' ? 'Code' : 'Runtime', area, name, status, detail, ...more });

    // 1. Runtime Error Log
    const ERR = errors(), OUT = outside();
    if (ERR.length === 0) {
      add('site-runtime-err', 'Runtime', 'JavaScript Runtime Errors', 'ok', '0 uncaught errors or promise rejections captured.');
    } else {
      add('site-runtime-err', 'Runtime', 'Runtime and Resource Errors', 'fail', `${ERR.length} error(s) captured. Latest: ${ERR[0].msg.slice(0, 90)}`, 'Open the Errors tab to inspect stack traces or export for AI.', { actions: [{ act: 'tab-errors', label: 'Open Errors tab', kind: 'primary' }] });
    }
    if (OUT.length) {
      const hosts = {}; OUT.forEach(l => { try { const h = new URL(l.src || l.msg.split(': ').pop()).host; hosts[h] = (hosts[h] || 0) + 1; } catch {} });
      const [host, n] = Object.entries(hosts).sort((a, b) => b[1] - a[1])[0] || ['', 0];
      add('site-outside-res', 'Network', 'Other sites', n >= 10 ? 'warn' : 'ok', `${OUT.length} picture, sound or map file(s) from other sites did not load for a moment. Most from ${host} (${n}).`, n >= 10 ? 'Open one of these files. If it opens, the other site was only busy.' : '', { actions: [{ act: 'tab-errors', label: 'Inspect in Errors', kind: 'alt' }] });
    }

    // 2. Core Modules & Scripts Loaded
    const expectedGlobals = [
      ['analyticsPage', 'frontend/js/ksing-analyzer.js'],
      ['ksingAnalyzerMount', 'frontend/js/ksing-analyzer.js'],
      ['videoAnalyzerMount', 'frontend/js/video-analyzer.js'],
      ['tcgPage', 'frontend/js/poke-tcg.js'],
      ['dailyQuizPage', 'frontend/js/daily-quiz.js'],
      ['langPage', 'frontend/js/lang-learn.js'],
      ['guitarPage', 'frontend/js/guitar-chords.js'],
      ['mrtPage', 'frontend/js/sg-mrt.js']
    ];
    const missingMod = expectedGlobals.filter(([fn]) => typeof window[fn] !== 'function');
    if (missingMod.length === 0) {
      add('site-modules', 'Modules', 'App Feature Modules', 'ok', `All ${expectedGlobals.length} core feature modules loaded cleanly.`);
    } else {
      add('site-modules', 'Modules', 'App Feature Modules', 'fail', `Missing ${missingMod.length}: ${missingMod.map(m => m[0]).join(', ')}`, 'Check browser network tab or SW cache version.');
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
      add('site-dup-ids', 'DOM & UI', 'Duplicate Element IDs', 'ok', `Checked ${idMap.size} DOM IDs — no duplicates.`);
    } else {
      add('site-dup-ids', 'DOM & UI', 'Duplicate Element IDs', 'warn', `${dupIds.length} duplicate ID(s): ${[...new Set(dupIds)].slice(0, 4).join(', ')}`, 'Duplicate IDs can break click handlers and form labels.');
    }

    const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    if (overflowPx <= 2) {
      add('site-overflow', 'DOM & UI', 'Viewport Horizontal Overflow', 'ok', `Fits cleanly within ${window.innerWidth}px viewport (0px overflow).`);
    } else {
      add('site-overflow', 'DOM & UI', 'Viewport Horizontal Overflow', 'warn', `Page overflows viewport by ${overflowPx}px on ${window.innerWidth}px width.`, 'Check wide tables, buttons, or flex rows without flex-wrap.');
    }

    const imgs = [...document.querySelectorAll('img')];
    const brokenImgs = imgs.filter(img => img.complete && img.naturalWidth === 0 && img.src);
    if (brokenImgs.length === 0) {
      add('site-imgs', 'DOM & UI', 'Image Integrity', 'ok', imgs.length ? `All ${imgs.length} visible images loaded.` : 'No broken images on current view.');
    } else {
      add('site-imgs', 'DOM & UI', 'Image Integrity', 'fail', `${brokenImgs.length} broken image(s): ${brokenImgs.slice(0, 2).map(i => i.src.slice(-36)).join(', ')}`, 'Replace dead image URLs or add onerror fallbacks.');
    }

    const domCount = document.querySelectorAll('*').length;
    add('site-dom-count', 'DOM & UI', 'DOM Complexity', domCount < 1800 ? 'ok' : (domCount < 3500 ? 'warn' : 'fail'), `${domCount.toLocaleString()} DOM nodes on current screen.`);

    // 4. Storage & Backups
    const st = measureStorage();
    STATE.storage = st;
    if (st.pct < 70) {
      add('site-storage', 'Storage', 'localStorage Quota', 'ok', `${st.totalKB} KB used across ${st.count} keys (~${st.pct}% of 5 MB limit).`);
    } else if (st.pct < 90) {
      add('site-storage', 'Storage', 'localStorage Quota', 'warn', `${st.totalKB} KB used (${st.pct}%). Largest: ${st.top[0]?.key || '—'}.`, 'Clear old scan caches if space gets tight.', { actions: [{ act: 'tab-storage', label: 'Open Storage tab', kind: 'alt' }] });
    } else {
      add('site-storage', 'Storage', 'localStorage Quota', 'fail', `${st.totalKB} KB used (${st.pct}% — near quota!).`, 'Delete large cached entries in Storage tab.', { actions: [{ act: 'tab-storage', label: 'Open Storage tab', kind: 'primary' }] });
    }

    // 5. Service Worker & Cache
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        const cacheNames = 'caches' in window ? await caches.keys() : [];
        if (reg && reg.active) {
          const latestCache = cacheNames[cacheNames.length - 1] || 'none';
          add('site-sw', 'PWA & Cache', 'Service Worker', 'ok', `Active · Cache: ${latestCache} (${cacheNames.length} cache bucket${cacheNames.length === 1 ? '' : 's'}).`);
        } else {
          add('site-sw', 'PWA & Cache', 'Service Worker', 'warn', 'Registered but not yet controlling this tab (reload once to activate).');
        }
      } catch (err) {
        add('site-sw', 'PWA & Cache', 'Service Worker', 'warn', `Could not inspect SW: ${err.message || err}`);
      }
    } else {
      add('site-sw', 'PWA & Cache', 'Service Worker', 'warn', 'Service Workers not supported in this browser.');
    }

    // 6. Firebase & Auth State
    const fbLoaded = typeof firebase !== 'undefined' || typeof window.FIREBASE_READY !== 'undefined';
    const online = navigator.onLine;
    add('site-net', 'Network', 'Connectivity & Auth', online ? 'ok' : 'warn', `${online ? 'Online' : 'Offline'} · ${fbLoaded ? 'Firebase SDK loaded' : 'Local / Guest mode'}.`);

    // 7. External Worker & API Reachability (parallel)
    if (online) {
      const [wk, lrc] = await Promise.all([
        pingUrl('https://lockinlah-manga.qiqi-kjqkjq.workers.dev/?ping=1'),
        pingUrl('https://lrclib.net/api/search?q=idol+yoasobi')
      ]);
      add('site-worker', 'Network', 'Cloudflare Media Worker', wk.ok || wk.status === 400 ? 'ok' : 'fail',
        wk.ok || wk.status === 400 ? `Reachable (${wk.ms} ms, HTTP ${wk.status}).` : `Unreachable (${wk.err || 'HTTP ' + wk.status}).`,
        wk.ok || wk.status === 400 ? '' : 'Check Cloudflare Worker quota or CORS headers.');
      add('site-lrclib', 'Network', 'LRCLIB Lyrics API', lrc.ok ? 'ok' : 'warn',
        lrc.ok ? `Reachable (${lrc.ms} ms).` : `Unavailable (${lrc.err || 'HTTP ' + lrc.status}).`,
        lrc.ok ? '' : 'K-Sing synced lyrics may fall back to alternate sources.');
    }

    await auditSafety(guard, online);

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

  // One file with every tab: Overview, Security, Code, Common problems, Errors and Storage.
  async function exportReport(onNotice) {
    if (!isOwner()) return;
    if (!STATE.checks.length) await runAudit();
    const strip = x => String(x).replace(/<[^>]+>/g, '');
    const full = area => {
      const cs = STATE.checks.filter(c => (c.area || 'site') === area);
      return cs.length ? cs.flatMap(c => [
        `### [${c.status.toUpperCase()}] ${c.name}`,
        c.detail,
        ...(c.why ? [`- **Why it matters:** ${c.why}`] : []),
        ...(c.exportLines?.length ? ['- **Breakdown:**', ...c.exportLines] : []),
        ...(c.fix ? [`- **How to improve:** ${c.fix}`] : []),
        ...(c.prevent ? [`- **How to prevent it:** ${c.prevent}`] : []),
        ...(c.tech ? [`- **Technical:** ${c.tech}`] : []),
        ...(c.link ? [`- **Link:** ${c.link}`] : []),
        ''
      ]) : ['- Not checked.', ''];
    };
    const problems = STATE.checks.filter(c => c.status === 'fail' || c.status === 'warn');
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
        ? problems.map(c => `- [${c.status.toUpperCase()}] (${c.group}) **${c.name}**: ${c.detail}${c.tech ? ` [${c.tech}]` : ''}${c.fix ? ` — Tip: ${c.fix}` : ''}`)
        : ['- None — all audit checks passed.']),
      ``,
      `# Tab: Security`, ``, ...full('security'),
      `# Tab: Code`, ``, ...full('code'),
      `## How the site is built`, ...MAP.map(([n, t, c]) => `- **${strip(n)}**: ${strip(t)} (\`${strip(c)}\`)`), ``,
      `# Tab: Common problems`, ``,
      ...COMMON.flatMap(([n, why, how, tech]) => [`### ${strip(n)}`, strip(why), `- **How to prevent it:** ${strip(how)}`, `- **Technical:** ${strip(tech)}`, '']),
      `# Tab: Errors`, ``,
      `## Runtime Errors (${errors().length})`,
      ...(errors().length ? errors().map(l => `- [${new Date(l.ts).toISOString()}] (${l.type} ×${l.count || 1}) \`${l.msg}\`${l.src ? ` @ ${l.src}` : ''}${l.view ? ` (view: ${l.view})` : ''}`) : ['- None']),
      ``,
      `## Other Sites (${outside().length}) - usually no code fix needed`,
      ...(outside().length ? outside().map(l => `- [${new Date(l.ts).toISOString()}] (×${l.count || 1}) ${l.msg}`) : ['- None']),
      ``,
      `# Tab: Overview, running checks`, ``, ...full('site'),
      `# Tab: Storage`, ``,
      `- **Page elements:** ${STATE.env?.domNodes ?? '?'} · **Load time:** ${STATE.env?.loadMs || '?'} · **Memory:** ${STATE.env?.heap || '?'}`,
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
    if (onNotice) onNotice('Exported markdown report for AI.');
  }

  const CHEV_SVG = '<svg class="sdx-chev" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M5.5 7.5 10 12l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ARROW_SVG = '<svg class="sdx-arr" viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M7.5 5 12.5 10l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  window.siteDebugMount = function siteDebugMount(el) {
    if (!el || !isOwner()) return;
    const LOOK = { ok: ['Good', '✓'], warn: ['Improve', '!'], fail: ['Fix now', '✕'], skip: ['Not checked', '–'] };
    const badge = (st, customText) => `<span class="sdx-badge ${st}"><i aria-hidden="true">${LOOK[st][1]}</i><span>${esc(customText || LOOK[st][0])}</span></span>`;
    const RANK = { fail: 0, warn: 1, skip: 2, ok: 3 };

    const actionButtons = c => {
      const btns = [];
      const acts = typeof c.buildActions === 'function' ? c.buildActions() : c.actions;
      if (Array.isArray(acts)) {
        for (const a of acts) {
          const cls = a.kind === 'primary' ? 'btn sdx-act-btn' : a.kind === 'danger' ? 'btn bad sdx-act-btn danger' : 'btn alt sdx-act-btn';
          btns.push(`<button type="button" class="${cls}" data-sd-act="${esc(a.act)}">${esc(a.label)}</button>`);
        }
      }
      if (c.link) btns.push(`<a href="${esc(c.link)}" target="_blank" rel="noopener noreferrer" class="btn alt sdx-act-btn">See it on GitHub ↗</a>`);
      return btns.length ? `<div class="sdx-row-acts">${btns.join('')}</div>` : '';
    };

    const row = c => {
      const id = c.id || c.name;
      const isOpen = STATE.deep || STATE.openIds.has(id);
      const hasDl = !!(c.why || c.fix || c.prevent || c.tech);
      const extraHtml = typeof c.buildExtra === 'function' ? c.buildExtra() : (c.extraHtml || '');
      const actHtml = actionButtons(c);
      return `<details class="sdx-row ${c.status}" data-sd-id="${esc(id)}"${isOpen ? ' open' : ''}>
        <summary>
          <span class="sdx-row-main">
            <b>${esc(c.name)}</b>
            <span class="mut">${esc(c.detail)}</span>
          </span>
          <span class="sdx-row-end">${badge(c.status)}${CHEV_SVG}</span>
        </summary>
        <div class="sdx-body">
          ${extraHtml}
          ${hasDl ? `<dl>
            ${c.why ? `<dt>Why it matters</dt><dd>${esc(c.why)}</dd>` : ''}
            ${c.fix ? `<dt>How to improve</dt><dd>${esc(c.fix)}</dd>` : ''}
            ${c.prevent ? `<dt>How to prevent it</dt><dd>${esc(c.prevent)}</dd>` : ''}
            ${c.tech ? `<dt>Technical</dt><dd class="tech">${esc(c.tech)}</dd>` : ''}
          </dl>` : (!extraHtml && !actHtml ? '<p class="mut sdx-empty-note">All clear — nothing to do here.</p>' : '')}
          ${actHtml}
        </div>
      </details>`;
    };

    const list = cs => `<div class="sdx-list">${[...cs].sort((a, b) => RANK[a.status] - RANK[b.status]).map(row).join('') || '<p class="mut sdx-pad">Checking…</p>'}</div>`;
    const of = area => STATE.checks.filter(c => (c.area || 'site') === area);

    const render = () => {
      if (!el.isConnected || !isOwner()) return;
      const todo = STATE.checks.filter(c => c.status === 'fail' || c.status === 'warn');
      const failCount = todo.filter(c => c.status === 'fail').length;
      const warnCount = todo.filter(c => c.status === 'warn').length;
      const checkedTime = STATE.lastRun ? new Date(STATE.lastRun).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';

      const tile = (target, name, cs, extra) => {
        const worst = cs.some(c => c.status === 'fail') ? 'fail' : cs.some(c => c.status === 'warn') ? 'warn' : cs.some(c => c.status === 'skip') || !cs.length ? 'skip' : 'ok';
        const good = cs.filter(c => c.status === 'ok').length;
        const seen = cs.filter(c => c.status !== 'skip').length;
        const issues = cs.filter(c => c.status === 'fail' || c.status === 'warn').length;
        const pct = seen ? Math.round((good / seen) * 100) : 0;
        const lbl = worst === 'fail' ? `${issues} to fix` : worst === 'warn' ? `${issues} to improve` : LOOK[worst][0];
        return `<button type="button" class="sdx-tile ${worst}" data-sd-tile="${target}">
          <span class="sdx-tile-top"><span class="mut">${name}</span>${ARROW_SVG}</span>
          <b class="sdx-tile-num">${cs.length ? `${good} of ${seen} good` : 'Checking…'}</b>
          <span class="sdx-meter" aria-hidden="true"><i style="width:${cs.length ? pct : 0}%"></i></span>
          <span class="sdx-tile-foot">${cs.length ? badge(worst, lbl) : ''}<small class="mut">${esc(extra)}</small></span>
        </button>`;
      };

      const errList = errors();
      const outList = outside();
      const filteredLogs = STATE.errFilter === 'site' ? errList : STATE.errFilter === 'outside' ? outList : LOGS;
      const runningChecks = of('site');
      const runningGood = runningChecks.filter(c => c.status === 'ok').length;
      const runningSeen = runningChecks.filter(c => c.status !== 'skip').length;
      const runningWorst = runningChecks.some(c => c.status === 'fail') ? 'fail' : runningChecks.some(c => c.status === 'warn') ? 'warn' : runningChecks.length ? 'ok' : 'skip';

      const TABS = [
        ['checks', 'Overview'],
        ['security', 'Security'],
        ['code', 'Code'],
        ['learn', 'Common problems'],
        ['errors', `Errors${LOGS.length ? ` <span class="sdx-cnt">${LOGS.length}</span>` : ''}`],
        ['storage', 'Storage']
      ];

      const summaryLine = STATE.running
        ? 'Running site checks…'
        : !STATE.checks.length
          ? 'Starting checks…'
          : failCount
            ? `${failCount} issue${failCount === 1 ? '' : 's'} to fix${warnCount ? `, ${warnCount} to improve` : ''}${checkedTime ? ` · Checked ${checkedTime}` : ''}`
            : warnCount
              ? `${warnCount} improvement${warnCount === 1 ? '' : 's'} suggested${checkedTime ? ` · Checked ${checkedTime}` : ''}`
              : `All checks look good${checkedTime ? ` · Checked ${checkedTime}` : ''}`;

      el.innerHTML = `<style>
        .sdx{
          --sd-ok:var(--ok);
          --sd-ok-bg:var(--okz,color-mix(in srgb,var(--ok) 15%,transparent));
          --sd-warn:light-dark(#92400e,#fcd34d);
          --sd-warn-bg:light-dark(#fef3c7,rgba(251,191,36,.16));
          --sd-fail:var(--no,light-dark(#c4302b,#f87171));
          --sd-fail-bg:var(--noz,color-mix(in srgb,#f87171 16%,transparent));
          --sd-skip:var(--mut);
          --sd-skip-bg:color-mix(in srgb,var(--mut) 14%,transparent);
          --sd-surface:var(--card,var(--bg));
          --sd-inset:color-mix(in srgb,var(--zone) 60%,transparent);
          display:grid;gap:16px;min-width:0
        }
        :root[data-look=glass] .sdx{
          --sd-warn:#fcd34d;
          --sd-warn-bg:rgba(251,191,36,.18);
          --sd-inset:rgba(255,255,255,.05)
        }
        .sdx-head{display:grid;gap:12px;min-width:0}
        .sdx-tabs{display:flex;align-items:center;gap:4px;overflow-x:auto;max-width:100%;border-bottom:1px solid var(--line);scrollbar-width:none;-webkit-overflow-scrolling:touch}
        .sdx-tabs::-webkit-scrollbar{display:none}
        .sdx-tab{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;min-height:42px;padding:8px 12px;margin:0 0 -1px;border:0;border-bottom:2.5px solid transparent;border-radius:0;background:none;color:var(--mut);font:500 14.5px/1.2 inherit;white-space:nowrap;cursor:pointer;transition:color .15s,border-color .15s}
        .sdx-tab:hover{color:var(--ink);box-shadow:none}
        .sdx-tab.on{color:var(--ink);font-weight:650;border-bottom-color:var(--co)}
        .sdx-cnt{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--zone);color:var(--ink);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
        .sdx-tab.on .sdx-cnt{background:var(--co);color:var(--coi)}

        .sdx-bar{display:flex;justify-content:space-between;align-items:center;gap:10px 14px;flex-wrap:wrap;min-width:0}
        .sdx-meta{font-size:13.5px;color:var(--mut);min-width:0}
        .sdx-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        .sdx-acts .btn,.sdx-acts .chip{min-height:36px;padding:6px 12px;font-size:13.5px;margin:0;border-radius:8px;white-space:nowrap}
        .sdx-notice{padding:10px 14px;border:1px solid var(--line);border-radius:10px;background:var(--sd-surface);font-size:13.5px;color:var(--ink)}

        .sdx-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
        .sdx-tile{display:grid;gap:10px;margin:0;padding:16px;border:1px solid var(--line);border-radius:14px;background:var(--sd-surface);color:var(--ink);font:inherit;text-align:left;cursor:pointer;transition:border-color .15s}
        .sdx-tile:hover{border-color:var(--co);box-shadow:none}
        .sdx-tile-top{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13.5px}
        .sdx-arr{color:var(--mut);flex:none;transition:transform .15s,color .15s}
        .sdx-tile:hover .sdx-arr{color:var(--co);transform:translateX(2px)}
        .sdx-tile-num{font-size:21px;line-height:1.15;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
        .sdx-meter{display:block;height:4px;border-radius:999px;background:var(--line);overflow:hidden}
        .sdx-meter i{display:block;height:100%;border-radius:999px;background:var(--sd-ok)}
        .sdx-tile.warn .sdx-meter i{background:var(--sd-warn)}
        .sdx-tile.fail .sdx-meter i{background:var(--sd-fail)}
        .sdx-tile.skip .sdx-meter i{background:var(--sd-skip)}
        .sdx-tile-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
        .sdx-tile-foot small{font-size:12.5px}

        .sdx-badge{display:inline-flex;align-items:center;gap:6px;flex:none;padding:3px 10px 3px 6px;border-radius:999px;font-size:12.5px;font-weight:650;line-height:1.2;white-space:nowrap}
        .sdx-badge i{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;font-style:normal;font-size:11px;font-weight:800}
        .sdx-badge.ok{color:var(--sd-ok);background:var(--sd-ok-bg)}
        .sdx-badge.ok i{background:var(--sd-ok);color:light-dark(#fff,#0b1614)}
        .sdx-badge.warn{color:var(--sd-warn);background:var(--sd-warn-bg)}
        .sdx-badge.warn i{background:var(--sd-warn);color:light-dark(#fff,#1a1405)}
        .sdx-badge.fail{color:var(--sd-fail);background:var(--sd-fail-bg)}
        .sdx-badge.fail i{background:var(--sd-fail);color:light-dark(#fff,#1f0a0a)}
        .sdx-badge.skip{color:var(--sd-skip);background:var(--sd-skip-bg)}
        .sdx-badge.skip i{background:var(--sd-skip);color:light-dark(#fff,#141414)}

        .sdx-sec-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px 12px;flex-wrap:wrap;margin-top:4px}
        .sdx-sec-head h3{margin:0;font-size:16.5px}
        .sdx-sec-head span{font-size:13px;color:var(--mut)}

        .sdx-list{display:grid;border:1px solid var(--line);border-radius:14px;background:var(--sd-surface);overflow:hidden}
        .sdx-pad{margin:0;padding:16px}
        .sdx-row+.sdx-row{border-top:1px solid var(--line)}
        .sdx-row summary{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:58px;padding:13px 16px;cursor:pointer;list-style:none;transition:background .15s}
        .sdx-row summary::-webkit-details-marker{display:none}
        .sdx-row summary:hover{background:color-mix(in srgb,var(--co) 6%,transparent);box-shadow:none}
        .sdx-row-main{display:grid;gap:3px;min-width:0;flex:1}
        .sdx-row-main b{font-size:15px;line-height:1.3}
        .sdx-row-main .mut{font-size:13.5px;line-height:1.45;overflow-wrap:anywhere}
        .sdx-row-end{display:inline-flex;align-items:center;gap:10px;flex:none}
        .sdx-chev{color:var(--mut);flex:none;transition:transform .18s ease}
        .sdx-row[open]>summary .sdx-chev,.sdx-acc[open]>summary .sdx-chev{transform:rotate(180deg);color:var(--ink)}

        .sdx-body{display:grid;gap:12px;padding:14px 16px 16px;border-top:1px solid var(--line);background:var(--sd-inset)}
        .sdx-row dl{display:grid;grid-template-columns:136px minmax(0,1fr);gap:8px 14px;margin:0;font-size:13.5px;line-height:1.5}
        .sdx-row dt{color:var(--mut);font-weight:500}
        .sdx-row dd{margin:0;overflow-wrap:anywhere}
        .sdx-row dd.tech{font-family:ui-monospace,Consolas,monospace;font-size:12.5px;color:var(--mut)}
        .sdx-empty-note{margin:0;font-size:13.5px}

        .sdx-subbox{display:grid;gap:8px;padding:11px 13px;border:1px solid var(--line);border-radius:10px;background:var(--sd-surface)}
        .sdx-subhead{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px}
        .sdx-subnote{margin:0;font-size:13px;line-height:1.45}
        .sdx-pills{display:flex;flex-wrap:wrap;gap:6px}
        .sdx-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;border:1px solid var(--line);background:var(--zone);color:var(--ink);font-size:12px;font-weight:600}
        .sdx-pill.warn{border-color:color-mix(in srgb,var(--sd-warn) 45%,var(--line));background:var(--sd-warn-bg);color:var(--sd-warn)}
        .sdx-pill code{font-size:11px;opacity:.85;font-weight:500}

        .sdx-mini-list{list-style:none;margin:0;padding:0;display:grid;gap:5px}
        .sdx-mini-list li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:4px 0;border-top:1px solid var(--line);font-size:12.5px}
        .sdx-mini-list li:first-child{border-top:0;padding-top:0}
        .sdx-mini-list code{overflow-wrap:anywhere;min-width:0;font-family:ui-monospace,Consolas,monospace;font-size:12px;color:var(--ink)}
        .sdx-mini-list>li>span:last-child{flex:none;color:var(--mut);font-variant-numeric:tabular-nums}
        .sdx-mini-right{display:inline-flex;align-items:center;gap:8px;flex:none}
        .sdx-mini-right b{min-width:24px;text-align:right;font-variant-numeric:tabular-nums;color:var(--ink)}

        .sdx-row-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:2px}
        .sdx-act-btn{min-height:36px!important;padding:6px 13px!important;font-size:13.5px!important;margin:0!important;border-radius:8px!important;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
        .sdx-act-btn.danger{background:var(--sd-fail);border-color:var(--sd-fail);color:light-dark(#fff,#1f0a0a)}

        .sdx-acc{border:1px solid var(--line);border-radius:14px;background:var(--sd-surface);overflow:hidden}
        .sdx-acc>summary{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:52px;padding:12px 16px;cursor:pointer;list-style:none;font-weight:600;font-size:15px}
        .sdx-acc>summary::-webkit-details-marker{display:none}
        .sdx-acc>summary:hover{background:color-mix(in srgb,var(--co) 6%,transparent);box-shadow:none}
        .sdx-acc-body{padding:0 12px 12px}
        .sdx-acc-body .sdx-list{border-radius:10px}

        .sdx-map{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin:0;padding:0;list-style:none}
        .sdx-map li{display:grid;align-content:start;gap:5px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--sd-surface);font-size:13.5px;line-height:1.45}
        .sdx-map code{font-size:12px;overflow-wrap:anywhere;color:var(--mut);font-family:ui-monospace,Consolas,monospace}

        .sdx-err-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
        .sdx-err-filters{display:flex;gap:6px;flex-wrap:wrap}
        .sdx-err-filters .chip{min-height:34px;padding:4px 11px;font-size:13px;margin:0}
        .sdx-err-list{display:grid;gap:8px}
        .sdx-err-card{display:grid;gap:6px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--sd-surface)}
        .sdx-err-msg{font-size:13.5px;font-weight:600;overflow-wrap:anywhere}
        .sdx-err-stack{margin:4px 0 0;padding:8px 10px;border-radius:8px;background:var(--zone);font-family:ui-monospace,Consolas,monospace;font-size:11.5px;line-height:1.45;overflow-x:auto;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--mut)}

        .sdx-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
        .sdx-stat{display:grid;gap:4px;padding:13px 14px;border:1px solid var(--line);border-radius:12px;background:var(--sd-surface)}
        .sdx-stat span{font-size:12.5px;color:var(--mut)}
        .sdx-stat b{font-size:17px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
        .sdx-kv-card{display:grid;gap:10px;padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--sd-surface)}
        .sdx-kv-row{display:grid;gap:5px;padding:8px 0;border-top:1px solid var(--line)}
        .sdx-kv-row:first-of-type{border-top:0;padding-top:2px}
        .sdx-kv-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px}
        .sdx-kv-top code{overflow-wrap:anywhere;min-width:0;font-family:ui-monospace,Consolas,monospace;font-size:12.5px}
        .sdx-kv-top span{flex:none;color:var(--mut);font-variant-numeric:tabular-nums;font-size:12.5px}
        .sdx-kv-bar{height:4px;border-radius:999px;background:var(--zone);overflow:hidden}
        .sdx-kv-bar i{display:block;height:100%;border-radius:999px;background:var(--co)}

        .sdx-foot{margin:0;font-size:12.5px;line-height:1.45}

        @media(max-width:760px){
          .sdx-tiles{grid-template-columns:1fr}
          .sdx-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
          .sdx-row dl{grid-template-columns:1fr;gap:2px}
          .sdx-row dd{margin-bottom:8px}
          .sdx-row summary{align-items:flex-start;padding:12px 13px}
          .sdx-body{padding:12px 13px 14px}
          .sdx-tab{padding:8px 10px;font-size:14px}
          .sdx-bar{align-items:flex-start}
          .sdx-acts{width:100%}
          .sdx-acts .btn,.sdx-acts .chip{flex:1 1 auto;justify-content:center}
        }
        @media(prefers-reduced-motion:reduce){.sdx-chev,.sdx-arr,.sdx-tab,.sdx-tile{transition:none}}
      </style><div class="sdx">
        <div class="sdx-head">
          <div class="sdx-tabs" role="tablist" aria-label="Site Health">${TABS.map(([id, name]) => `<button type="button" class="sdx-tab${STATE.subTab === id ? ' on' : ''}" role="tab" aria-selected="${STATE.subTab === id}" data-sd-tab="${id}">${name}</button>`).join('')}</div>
          <div class="sdx-bar">
            <span class="sdx-meta">${esc(summaryLine)}</span>
            <div class="sdx-acts">
              <button type="button" class="chip${STATE.deep ? ' on' : ''}" id="sd-deep" aria-pressed="${STATE.deep}">Technical</button>
              <button type="button" class="btn alt" id="sd-export">Export for AI</button>
              <button type="button" class="btn" id="sd-run"${STATE.running ? ' disabled' : ''}>${STATE.running ? 'Checking…' : 'Check again'}</button>
            </div>
          </div>
        </div>
        ${STATE.notice ? `<div class="sdx-notice" role="status">${esc(STATE.notice)}</div>` : ''}
        ${STATE.subTab === 'checks' ? `
          <div class="sdx-tiles">
            ${tile('security', 'Security', of('security'), 'Is the data safe?')}
            ${tile('code', 'Code', of('code'), 'Is it well built?')}
            ${tile('running', 'Running', runningChecks, `${errList.length} error${errList.length === 1 ? '' : 's'} caught${outList.length ? `, ${outList.length} other-site` : ''}`)}
          </div>
          <div class="sdx-sec-head">
            <h3>What to do next</h3>
            <span>${todo.length ? `${todo.length} item${todo.length === 1 ? '' : 's'} · Select a row for steps & actions` : 'All clear'}</span>
          </div>
          ${todo.length ? list(todo) : `<div class="sdx-list"><p class="mut sdx-pad">${STATE.running || !STATE.checks.length ? 'Checking…' : 'Nothing to fix right now. Every check passed.'}</p></div>`}
          <details class="sdx-acc" id="sd-running-details"${STATE.deep ? ' open' : ''}>
            <summary>
              <span>All running checks</span>
              <span class="sdx-row-end">${runningChecks.length ? badge(runningWorst, `${runningGood} of ${runningSeen} good`) : ''}${CHEV_SVG}</span>
            </summary>
            <div class="sdx-acc-body">${list(runningChecks)}</div>
          </details>
          <p class="mut sdx-foot">Only your owner account can open this page; other admins cannot. These are quick browser-side checks and do not replace a full security audit.</p>
        ` : STATE.subTab === 'security' ? `
          <div class="sdx-sec-head"><h3>Security checks</h3><span>Select any row for steps &amp; actions</span></div>
          ${list(of('security'))}
        ` : STATE.subTab === 'code' ? `
          <div class="sdx-sec-head"><h3>Code checks</h3><span>Select any row for file breakdown &amp; steps</span></div>
          ${list(of('code'))}
          <div class="sdx-sec-head"><h3>How the site is built</h3><span>${STATE.codeStats?.partsCount > 1 ? `${STATE.codeStats.partsCount} modular files in frontend/` : 'Architecture overview'}</span></div>
          <ol class="sdx-map">${MAP.map(([n, t, c]) => `<li><b>${esc(n)}</b><span class="mut">${esc(t)}</span>${STATE.deep ? `<code>${esc(c)}</code>` : ''}</li>`).join('')}</ol>
          <div><a href="https://github.com/Hub234JQ/LockInLah/actions" target="_blank" rel="noopener noreferrer" class="btn alt sdx-act-btn">Open GitHub Actions ↗</a></div>
        ` : STATE.subTab === 'learn' ? `
          <div class="sdx-sec-head"><h3>Common problems</h3><span>Real issues this site has run into and how to prevent them</span></div>
          <div class="sdx-list">${COMMON.map(([n, why, how, tech], i) => {
            const cid = 'common-' + i;
            return `<details class="sdx-row" data-sd-id="${cid}"${STATE.deep || STATE.openIds.has(cid) ? ' open' : ''}>
              <summary><span class="sdx-row-main"><b>${esc(n)}</b><span class="mut">${esc(why)}</span></span><span class="sdx-row-end">${CHEV_SVG}</span></summary>
              <div class="sdx-body"><dl><dt>How to prevent it</dt><dd>${esc(how)}</dd><dt>Technical</dt><dd class="tech">${esc(tech)}</dd></dl></div>
            </details>`;
          }).join('')}</div>
        ` : STATE.subTab === 'errors' ? `
          <div class="sdx-err-bar">
            <div class="sdx-err-filters" role="group" aria-label="Filter errors">
              <button type="button" class="chip${STATE.errFilter === 'all' ? ' on' : ''}" data-sd-ef="all">All (${LOGS.length})</button>
              <button type="button" class="chip${STATE.errFilter === 'site' ? ' on' : ''}" data-sd-ef="site">This site (${errList.length})</button>
              <button type="button" class="chip${STATE.errFilter === 'outside' ? ' on' : ''}" data-sd-ef="outside">Other sites (${outList.length})</button>
            </div>
            ${LOGS.length ? '<button type="button" class="chip" id="sd-clear-logs" style="min-height:34px;padding:4px 11px;font-size:13px;margin:0">Clear errors</button>' : ''}
          </div>
          <div class="sdx-err-list">
            ${filteredLogs.length ? filteredLogs.map(l => `<div class="sdx-err-card">
              <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                ${isOutside(l) ? `<span class="sdx-pill">Other site${l.count > 1 ? ` ×${l.count}` : ''}</span>` : badge('fail', `${l.type.toUpperCase()}${l.count > 1 ? ` ×${l.count}` : ''}`)}
                <span class="mut" style="font-size:12px">${new Date(l.ts).toLocaleString()}${l.view ? ` · view: ${esc(l.view)}` : ''}</span>
              </div>
              <div class="sdx-err-msg">${esc(l.msg)}</div>
              ${l.src ? `<div class="mut" style="font-size:12px;overflow-wrap:anywhere">${esc(l.src)}</div>` : ''}
              ${STATE.deep && l.stack ? `<pre class="sdx-err-stack">${esc(l.stack)}</pre>` : ''}
            </div>`).join('') : `<div class="sdx-list"><p class="mut sdx-pad">${LOGS.length ? 'No items in this filter.' : 'No runtime errors captured. Everything is running cleanly.'}</p></div>`}
          </div>
        ` : `
          <div class="sdx-stats">
            <div class="sdx-stat"><span>localStorage</span><b>${STATE.storage?.totalKB ?? 0} KB</b><span class="sdx-meter" aria-hidden="true"><i style="width:${STATE.storage?.pct ?? 0}%"></i></span></div>
            <div class="sdx-stat"><span>DOM nodes</span><b>${STATE.env?.domNodes?.toLocaleString() ?? '—'}</b></div>
            <div class="sdx-stat"><span>Load time</span><b>${esc(STATE.env?.loadMs || '—')}</b></div>
            <div class="sdx-stat"><span>Viewport</span><b>${esc(STATE.env?.viewport?.split(' ')[0] || window.innerWidth)} × ${window.innerHeight}</b></div>
          </div>
          <div class="sdx-kv-card">
            <div class="sdx-subhead">
              <b>Largest localStorage keys</b>
              <span class="mut">${STATE.storage?.count ?? 0} keys · ${STATE.storage?.pct ?? 0}% of 5 MB${STATE.deep && STATE.env?.heap ? ` · Heap ${esc(STATE.env.heap)}` : ''}</span>
            </div>
            ${(() => {
              const top = STATE.storage?.top || [];
              const maxB = top[0]?.bytes || 1;
              return top.length ? top.map(k => `<div class="sdx-kv-row">
                <div class="sdx-kv-top"><code>${esc(k.key)}</code><span>${(k.bytes / 1024).toFixed(1)} KB</span></div>
                <div class="sdx-kv-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round((k.bytes / maxB) * 100))}%"></i></div>
              </div>`).join('') : '<p class="mut" style="margin:0;font-size:13px">No keys stored.</p>';
            })()}
          </div>
        `}
      </div>`;

      // Tab switching
      el.querySelectorAll('[data-sd-tab]').forEach(b => b.addEventListener('click', () => {
        STATE.subTab = b.dataset.sdTab;
        STATE.notice = '';
        render();
      }));

      // Summary tile navigation
      el.querySelectorAll('[data-sd-tile]').forEach(b => b.addEventListener('click', () => {
        const target = b.dataset.sdTile;
        if (target === 'running') {
          if (errors().length > 0) {
            STATE.subTab = 'errors';
            STATE.errFilter = 'site';
            render();
          } else {
            const acc = el.querySelector('#sd-running-details');
            if (acc) { acc.open = true; acc.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
          }
          return;
        }
        STATE.subTab = target;
        STATE.notice = '';
        render();
      }));

      // Track open/closed <details> rows so actions preserve expanded state
      el.querySelectorAll('details[data-sd-id]').forEach(d => d.addEventListener('toggle', () => {
        if (STATE.deep) return;
        const id = d.dataset.sdId;
        if (d.open) STATE.openIds.add(id);
        else STATE.openIds.delete(id);
      }));

      // Direct check action buttons
      el.querySelectorAll('[data-sd-act]').forEach(b => b.addEventListener('click', () => {
        const act = b.dataset.sdAct;
        if (act === 'open-ai-settings') {
          if (!openAiSettings(false)) { STATE.notice = 'Open Settings → AI from the main menu to manage saved keys.'; render(); }
        } else if (act === 'open-lmstudio') {
          if (!openAiSettings(true)) { STATE.notice = 'Open Settings → AI and pick LM Studio to run locally.'; render(); }
        } else if (act === 'arm-clear-keys') {
          STATE.openIds.add('sec-saved-keys');
          STATE.confirmClearKeys = true;
          render();
        } else if (act === 'cancel-clear-keys') {
          STATE.openIds.add('sec-saved-keys');
          STATE.confirmClearKeys = false;
          render();
        } else if (act === 'confirm-clear-keys') {
          const n = clearCloudAiKeys();
          STATE.confirmClearKeys = false;
          STATE.notice = n ? `Cleared ${n} saved cloud AI key${n === 1 ? '' : 's'} from this browser.` : 'No cloud AI keys were removed.';
          runAudit(render);
        } else if (act === 'copy-hidden-errors') {
          const st = STATE.codeStats;
          const text = st?.topCatchFiles?.length
            ? `Empty catch {} breakdown (${st.empty} total: ${st.saveCatches} saving/sync/files, ${st.helperCatches} UI/helper):\n` + st.topCatchFiles.map(x => `- ${x.file}: ${x.count} (${x.saveRisk ? 'saving/sync/files' : 'UI/helper'})`).join('\n')
            : 'No hidden-error breakdown available.';
          navigator.clipboard?.writeText(text).then(
            () => { STATE.notice = 'Copied hidden-error file breakdown to clipboard.'; render(); },
            () => { STATE.notice = 'Could not copy automatically. Use Export for AI instead.'; render(); }
          );
        } else if (act === 'tab-errors') {
          STATE.subTab = 'errors';
          STATE.errFilter = 'site';
          render();
        } else if (act === 'tab-storage') {
          STATE.subTab = 'storage';
          render();
        }
      }));

      // Errors filter chips
      el.querySelectorAll('[data-sd-ef]').forEach(b => b.addEventListener('click', () => {
        STATE.errFilter = b.dataset.sdEf;
        render();
      }));

      el.querySelector('#sd-deep')?.addEventListener('click', () => { STATE.deep = !STATE.deep; render(); });
      el.querySelector('#sd-run')?.addEventListener('click', () => { STATE.notice = ''; runAudit(render); });
      el.querySelector('#sd-export')?.addEventListener('click', () => exportReport(msg => { STATE.notice = msg; render(); }));
      el.querySelector('#sd-clear-logs')?.addEventListener('click', () => {
        LOGS = [];
        saveLogs();
        updateBadge();
        STATE.notice = 'Cleared runtime error log.';
        runAudit(render);
      });
    };

    if (!STATE.lastRun) runAudit(render);
    else render();
  };
})();
