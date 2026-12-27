// Owner rule (28 Dec 2026): the Serper key box lives inside Settings > Connections > Connected services,
// opened by the key button on the Web Search card. It must never come back as its own box at the top.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
test('Serper key box sits in Connected services, opened from the Web Search card', () => {
  const s = fs.readFileSync(path.join(__dirname, '../frontend/pages/settings/settings.js'), 'utf8');
  const html = s.slice(s.indexOf('function connectionsSettingsHTML'), s.indexOf('function settings('));
  assert.ok(html.indexOf('id="ggg-connection-settings"') > html.indexOf('Connected services'), 'key box must be after the Connected services heading');
  assert.ok(!/<section id="ggg-connection-settings"/.test(html), 'no separate section for the key box');
  assert.match(s, /data-a="conn-search-key"/);
});
