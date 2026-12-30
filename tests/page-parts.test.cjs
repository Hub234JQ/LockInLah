// Pages listed in frontend/lazy.txt load their code when first used (tools/page-parts.mjs). These checks catch a part
// that would fail in the browser: one that does not parse, or a stand-in that asks a part for a function it lacks.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const crypto = require('node:crypto'), hash = t => crypto.createHash('sha1').update(t).digest('hex').slice(0, 10);
const doors = fs.existsSync(path.join(root, 'frontend/parts/doors.js')) ? read('frontend/parts/doors.js') : '';
const parts = new Map([...doors.matchAll(/LIL_PARTS\.set\('([a-z0-9-]+)','\.\/frontend\/parts\/\1\.js\?v=([0-9a-f]+)'\)/g)].map(m => [m[1], m[2]]));

test('every part parses, and its address matches its content', () => {
  for (const [name, v] of parts) {
    const text = read(`frontend/parts/${name}.js`);
    assert.doesNotThrow(() => new vm.Script(text, { filename: `frontend/parts/${name}.js` }), name);
    assert.ok(text.endsWith(`/*v=${v}*/\n`), `frontend/parts/${name}.js must end with its version`);
    assert.equal(hash(text.slice(0, -`/*v=${v}*/\n`.length)), v, `frontend/parts/${name}.js changed after sync: run node tools/site.mjs sync`);
  }
});
test('every stand-in asks its part for a function the part gives', () => {
  const gives = new Map([...parts.keys()].map(n => [n, new Set(read(`frontend/parts/${n}.js`).match(/;\(\{([^}]*)\}\)\n\/\/# sourceURL=/)[1].split(',').filter(Boolean))]));
  const missing = [];
  for (const m of doors.matchAll(/^(?:function (\w+)\(\)|const (\w+)=function\(\))\{return lilPartNeed\('([a-z0-9-]+)'\)\.(\w+)\.apply/gm)) {
    const name = m[1] || m[2];
    if (name !== m[4] || !gives.get(m[3])?.has(name)) missing.push(`${m[3]}: ${name}`);
  }
  assert.deepEqual(missing, []);
});
test('the page holds the stand-ins and the part loader', () => {
  const html = read('index.html');
  if (!parts.size) return;
  assert.ok(html.includes('/*@file frontend/parts/doors.js*/') && html.includes('function lilPartNeed('));
});
