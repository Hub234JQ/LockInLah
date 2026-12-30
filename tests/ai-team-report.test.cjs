const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
/* owner rule (30 Dec 2026): "is it live?" is a 1-second check, and every AI shows pictures of what it changed */
const doc = fs.readFileSync(path.join(__dirname, '../docs/AI-TEAM.md'), 'utf8');
const team = fs.readFileSync(path.join(__dirname, '../tools/team.mjs'), 'utf8'), site = fs.readFileSync(path.join(__dirname, '../tools/team-site.mjs'), 'utf8');
test('team rules keep the quick live check and the pictures rule', () => {
  assert.match(doc, /team\.mjs live/); assert.match(doc, /screenshot/i);
  assert.match(team, /async function live\(\)/); assert.match(site, /team\.mjs live/); assert.match(site, /screenshot/i);
});
