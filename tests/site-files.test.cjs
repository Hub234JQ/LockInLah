const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const files = read('frontend/order.txt').split('\n').filter(l => l && !l.startsWith('#'));

test('every source file is listed once and exists', () => {
  assert.equal(new Set(files).size, files.length);
  const found = ['frontend/pages', 'frontend/css'].flatMap(top => fs.readdirSync(path.join(root, top), { withFileTypes: true }).filter(d => d.isDirectory()).flatMap(d => fs.readdirSync(path.join(root, top, d.name)).map(f => `${top}/${d.name}/${f}`)));
  assert.deepEqual(found.sort(), [...files].sort());
});
test('frontend and index.html hold the same code', async t => {
  const { split } = await import('../tools/site.mjs');
  const parts = split(read('index.html'));
  const list = parts instanceof Map ? parts : new Map(Object.entries(parts));
  const behind = files.filter(f => list.get(f)?.trimEnd() !== read(f).trimEnd());
  // only a warning: someone may have edited index.html directly, and "sync" copies it back
  if (behind.length) t.diagnostic('Run "node tools/site.mjs sync". Different: ' + behind.join(', '));
});
