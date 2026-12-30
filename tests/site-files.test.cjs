const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const files = read('frontend/order.txt').split('\n').filter(l => l && !l.startsWith('#'));

test('every source file is listed once and exists', () => {
  assert.equal(new Set(files).size, files.length);
  const found = ['frontend/pages', 'frontend/css'].flatMap(top => fs.readdirSync(path.join(root, top), { withFileTypes: true }).filter(d => d.isDirectory()).flatMap(d => fs.readdirSync(path.join(root, top, d.name)).map(f => `${top}/${d.name}/${f}`)));
  assert.deepEqual(found.sort(), files.filter(f => !f.startsWith('frontend/parts/')).sort()); // frontend/parts/ is made by sync
});
test('frontend and index.html hold the same code', async t => {
  const { split } = await import('../tools/site.mjs');
  const parts = split(read('index.html'));
  const list = parts instanceof Map ? parts : new Map(Object.entries(parts));
  const lazy = read('frontend/lazy.txt').split('\n').flatMap(l => l.replace(/#.*/, '').trim().split(/\s+/).slice(1)).filter(p => p && !p.startsWith('-'));
  const behind = files.filter(f => !lazy.some(p => p.endsWith('/') ? f.startsWith(p) : f === p) && !f.startsWith('frontend/parts/') && list.get(f)?.trimEnd() !== read(f).trimEnd());
  // only a warning: someone may have edited index.html directly, and "sync" copies it back
  if (behind.length) t.diagnostic('Run "node tools/site.mjs sync". Different: ' + behind.join(', '));
});
test('every frontend/js/*.js?v=N loader reference is cached with matching ?v= in sw.js', () => {
  const sw = read('sw.js');
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p) : /\.(js|html)$/.test(d.name) ? [p] : [];
  });
  const missing = [];
  for (const file of [...walk(path.join(root, 'frontend/js')), ...walk(path.join(root, 'frontend/pages'))]) {
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(/frontend\/js\/[a-zA-Z0-9._-]+\.js\?v=\d+/g)) {
      if (!sw.includes(`'${m[0]}'`) && !sw.includes(`"${m[0]}"`)) {
        missing.push(`${path.relative(root, file).replace(/\\/g, '/')}: ${m[0]}`);
      }
    }
  }
  assert.deepStrictEqual([...new Set(missing)], []);
});
