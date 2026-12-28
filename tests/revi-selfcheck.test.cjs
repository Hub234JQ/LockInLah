// Revi's built-in self-check (Settings > Self-check) must pass with the current on-device answers.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const read = f => readFileSync(join(__dirname, '../frontend/js/', f), 'utf8');

test('every self-check case passes', () => {
  const store = new Map(), localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const window = { aiBridge: { name: () => 'LM Studio', person: () => 'Sam' } };
  const env = { window, localStorage, fetch: async () => ({ ok: false, status: 500 }), crypto: require('node:crypto').webcrypto, AbortSignal, URLSearchParams, Intl, Date, console, setTimeout, performance };
  for (const f of ['ai-facts.js', 'revi-live.js', 'revi-selfcheck.js']) runInNewContext(read(f), env);
  const r = window.reviSelfCheck.run(new Date('2026-12-26T06:00:00Z'));
  assert.ok(r.total >= 25);
  assert.equal(r.passed, r.total, window.reviSelfCheck.report(r));
});
