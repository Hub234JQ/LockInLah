// Pure helper logic copied verbatim from frontend/js/ksing-analyzer.js so it can be
// unit-tested with node:test without a browser or network.
//
// LIMIT (read before editing): frontend/js/ksing-analyzer.js is an IIFE and exports
// nothing, so these functions are COPIES, not imports. If you change norm,
// parseLen or offsetHint in frontend/js/ksing-analyzer.js, mirror the change here or
// the tests will silently stop guarding the real code. Keep the two byte-for-
// byte identical. A future refactor that makes the analyzer export these would
// let this file import them instead of copying them.

// --- copied from frontend/js/ksing-analyzer.js: norm() ---
export function norm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+/g, '');
}

// --- copied from frontend/js/ksing-analyzer.js: parseLen() ---
export function parseLen(lenStr) {
  const parts = String(lenStr || '').split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

// --- copied from frontend/js/ksing-analyzer.js: offsetHint() ---
export function offsetHint(signed, absDiff) {
  const n = Number(signed);
  if (!Number.isFinite(n) || n === 0) {
    // Direction unknown (one duration missing): keep the original wording.
    return `Timing drift (${absDiff ?? 0}s diff \u2014 tap line to snap)`;
  }
  const secs = Math.abs(Math.round(n));
  // Video longer than the lyric track -> lyrics appear early -> nudge them later (+).
  // Video shorter -> lyrics appear late -> nudge them earlier (-).
  const dir = n > 0 ? `later (+${secs}s)` : `earlier (\u2212${secs}s)`;
  return `Timing drift (${secs}s \u2014 nudge lyrics ${dir}, or tap a line to snap)`;
}
