import assert from 'node:assert/strict';
import { test } from 'node:test';
import { norm, parseLen, offsetHint } from './ksing-helpers.js';

// norm(): title/artist normalizer used to match songs and de-duplicate them.
// It lowercases and strips everything except a-z, 0-9 and CJK/Hangul ranges.
test('norm lowercases and strips spaces, punctuation and symbols', () => {
  assert.equal(norm('Bling-Bang-Bang-Born'), 'blingbangbangborn');
  assert.equal(norm('As It Was'), 'asitwas');
  assert.equal(norm('KICK BACK'), 'kickback');
  assert.equal(norm('Die With A Smile!'), 'diewithasmile');
});

test('norm keeps Japanese, Chinese and Korean characters', () => {
  assert.equal(norm('夜に駆ける'), '夜に駆ける');       // kanji + hiragana
  assert.equal(norm('アイドル'), 'アイドル');             // katakana
  assert.equal(norm('APT. 아파트'), 'apt아파트');         // mixed latin + hangul
});

test('norm handles empty and nullish input without throwing', () => {
  assert.equal(norm(''), '');
  assert.equal(norm(null), '');
  assert.equal(norm(undefined), '');
});

// parseLen(): turns a "m:ss" or "h:mm:ss" duration string into seconds.
test('parseLen reads mm:ss and hh:mm:ss durations', () => {
  assert.equal(parseLen('3:30'), 210);
  assert.equal(parseLen('0:45'), 45);
  assert.equal(parseLen('1:00:00'), 3600);
  assert.equal(parseLen('1:02:03'), 3723);
});

test('parseLen returns 0 for missing or unparseable input', () => {
  assert.equal(parseLen(''), 0);
  assert.equal(parseLen(null), 0);
  assert.equal(parseLen('abc'), 0);   // NaN part -> 0
  assert.equal(parseLen('210'), 0);   // single part is not a duration
});

// offsetHint(): the direction of the timing-drift nudge. This is the core rule
// the task calls out: video LONGER than the lyric track -> lyrics start too
// early -> nudge them LATER (+); video SHORTER -> nudge them EARLIER (-).
test('offsetHint nudges later when the video is longer (positive signed)', () => {
  const label = offsetHint(5, 5);
  assert.match(label, /later \(\+5s\)/);
  assert.doesNotMatch(label, /earlier/);
});

test('offsetHint nudges earlier when the video is shorter (negative signed)', () => {
  const label = offsetHint(-4, 4);
  assert.match(label, /earlier \(\u22124s\)/);   // U+2212 minus sign
  assert.doesNotMatch(label, /later/);
});

test('offsetHint rounds the drift and uses the absolute value in the label', () => {
  assert.match(offsetHint(3.4, 3.4), /\(3s/);     // rounds down
  assert.match(offsetHint(-2.6, 2.6), /\(3s/);    // rounds away, absolute
});

test('offsetHint keeps the neutral wording when direction is unknown', () => {
  assert.equal(offsetHint(0, 7), 'Timing drift (7s diff \u2014 tap line to snap)');
  assert.equal(offsetHint(NaN, 2), 'Timing drift (2s diff \u2014 tap line to snap)');
  assert.equal(offsetHint(undefined, undefined), 'Timing drift (0s diff \u2014 tap line to snap)');
});
