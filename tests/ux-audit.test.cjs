// Small UI and reliability fixes from the audit log: buttons, focus rings, reduced motion, timeouts, picture links.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const src = f => readFileSync(join(__dirname, '..', f), 'utf8');

test('UX1: sign-in buttons are plain buttons and icon buttons have names', () => {
  const si = src('frontend/pages/account/sign-in-page.js');
  assert.equal((si.match(/<button(?![^>]*type=)[^>]*>/g) || []).length, 0);
  assert.match(src('frontend/pages/whole-page/body.html'), /id="mini-track"[^>]*aria-label=/);
  assert.match(src('frontend/pages/ai/chat-pictures.js'), /data-x="hide" aria-label="Hide picture"/);
});
test('UX2: keyboard focus shows, and puzzle animations respect reduced motion', () => {
  assert.match(src('frontend/css/fun/piano.css'), /\.pn-keys:focus-visible\{outline/);
  assert.match(src('frontend/css/shared/quick-search.css'), /\.cmd-top:focus-within/);
  assert.match(src('frontend/css/shared/quick-search.css'), /\.cmd-item:focus-visible,\.mfs-item:focus-visible\{outline:/);
  assert.match(src('frontend/css/new-design/look.css'), /:is\(\.cmd-item,\.mfs-item\):focus-visible\{outline-offset:-2px\}/);
  assert.match(src('frontend/css/shared/quick-search.css'), /\.mfs-grab\{[^}]*touch-action:none/);
  assert.match(src('frontend/css/shared/quick-search.css'), /\.mfs-item\{[^}]*touch-action:manipulation/);
  assert.match(src('frontend/css/games/court-finder.css'), /\.ct-find:focus-within\{outline/);
  assert.match(src('frontend/css/karaoke/lyrics.css'), /prefers-reduced-motion:reduce\)\{\.sd-grid button\.bad,\.mn-grid button\.open\{animation:none\}/);
});
test('UX5: style variables set by script have fallbacks', () => {
  assert.match(src('frontend/css/ai/chat.css'), /var\(--ch-options,2\)/);
  assert.doesNotMatch(src('frontend/css/new-design/home-today.css'), /var\(--hue\)/);
  assert.match(src('frontend/css/new-design/look-settings.css'), /var\(--b,#888\)/);
});
test('F1/F4: manga chapter saves and Git fetches cannot hang', () => {
  const off = src('frontend/pages/manga/offline.js');
  assert.match(off, /AbortSignal\.timeout\?\.\(15000\)/);
  assert.match(off, /Math\.min\(4,pages\.length\)/);
  assert.match(off, /blobs\[i\]=b;/);
  assert.equal((src('frontend/pages/tracker/linked-folder.js').match(/AbortSignal\.timeout\?\.\(15000\)/g) || []).length, 2);
});
test('F2: the old photo strip picture link is released', () => {
  assert.match(src('frontend/pages/games/photo-copy.js'), /PHG_URL&&URL\.revokeObjectURL\(PHG_URL\)/);
});
