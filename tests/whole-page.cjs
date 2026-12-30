/* index.html as if no page loaded later: the files listed in frontend/lazy.txt go back in whole, and their stand-ins
   (frontend/parts/doors.js) come out. Tests that read the page's code use this, so they see every function. */
const fs = require('node:fs'), path = require('node:path');
module.exports = function wholePage(root = path.join(__dirname, '..')) {
  const read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
  const html = read('index.html'), lazyFile = path.join(root, 'frontend/lazy.txt');
  if (!fs.existsSync(lazyFile)) return html;
  const order = read('frontend/order.txt').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  const lazy = new Set();
  for (const line of read('frontend/lazy.txt').split('\n')) {
    const [, ...paths] = line.replace(/#.*/, '').trim().split(/\s+/);
    for (const p of paths) if (p && !p.startsWith('-')) order.filter(f => f.endsWith('.js') && (p.endsWith('/') ? f.startsWith(p) : f === p)).forEach(f => lazy.add(f));
  }
  const out = []; let skip = false;
  for (const line of html.split('\n')) {
    const m = line.match(/^\/\*@file (frontend\/[a-z0-9/._-]+)\*\/$/);
    if (m) { out.push(line); skip = lazy.has(m[1]) || m[1] === 'frontend/parts/doors.js'; if (lazy.has(m[1])) out.push(read(m[1]).replace(/\n$/, '')); continue; }
    if (!skip) out.push(line);
  }
  return out.join('\n');
};
