/* index.html is one big page. Its code is kept in small files under frontend/ so people can find and edit it.
     node tools/site.mjs sync    copy changes both ways: frontend/ -> index.html, and index.html -> frontend/
     node tools/site.mjs check   say what is out of step, change nothing
   Every part of index.html starts with a line like  @file frontend/pages/music/player.js  inside a comment.
   frontend/order.txt lists the files in page order. frontend/.sync.json remembers each part as it was at the last sync. */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join as at, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FIRST = 'frontend/pages/whole-page/start.html';
export const mark = f => `/*@file ${f}*/`;
const read = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), hash = t => createHash('sha1').update(t).digest('hex').slice(0, 12);

export function split(html) {
  const parts = new Map(); let name = FIRST, lines = [];
  const add = () => { if (parts.has(name)) throw new Error(`${name} is marked twice in index.html`); parts.set(name, lines.join('\n')); };
  for (const line of html.split('\n')) {
    const m = line.match(/^\/\*@file (frontend\/[a-z0-9/._-]+)\*\/$/);
    if (m) { if (m[1].includes('..')) throw new Error('Bad file name ' + m[1]); add(); name = m[1]; lines = []; } else lines.push(line);
  }
  add(); return parts;
}
export const join = parts => [...parts].map(([f, t], i) => (i ? mark(f) + '\n' : '') + t).join('\n');

/* page: parts in index.html. files: parts in frontend/. base: hashes from the last sync */
export function merge(page, files, order, base) {
  const out = new Map(), toPage = [], toFile = [], clash = [];
  for (const f of new Set([...order, ...page.keys()])) {
    const p = page.get(f), s = files.get(f);
    if (p === s) out.set(f, p);
    else if (s === undefined || (p !== undefined && base[f] === hash(s))) { out.set(f, p); toFile.push(f); }
    else if (p === undefined || base[f] === hash(p)) { out.set(f, s); toPage.push(f); }
    else { out.set(f, p); clash.push(f); }
  }
  return { out, toPage, toFile, clash };
}

function main(cmd, root) {
  const P = f => at(root, f), page = split(read(P('index.html')));
  const order = existsSync(P('frontend/order.txt')) ? read(P('frontend/order.txt')).split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')) : [...page.keys()];
  /* a part ends without a line break on the page; its file ends with one, like any other file */
  const files = new Map([...new Set([...order, ...page.keys()])].filter(f => existsSync(P(f))).map(f => [f, read(P(f)).replace(/\n$/, '')]));
  const base = existsSync(P('frontend/.sync.json')) ? JSON.parse(read(P('frontend/.sync.json'))) : {}, r = merge(page, files, order, base);
  const lost = order.filter(f => !page.has(f) && !files.has(f)); if (lost.length) throw new Error('Listed in frontend/order.txt but missing: ' + lost.join(', '));
  if (r.toPage.length) console.log('Newer in frontend: ' + r.toPage.join(', '));
  if (r.toFile.length) console.log('Newer in index.html: ' + (r.toFile.length > 12 ? r.toFile.length + ' files' : r.toFile.join(', ')));
  if (r.clash.length) { console.log('Changed in BOTH places, fix by hand first: ' + r.clash.join(', ')); return 1; }
  if (cmd === 'check') { if (!r.toPage.length && !r.toFile.length) console.log('index.html and frontend match.'); return 0; }
  const put = (f, t) => { mkdirSync(dirname(P(f)), { recursive: true }); if (!existsSync(P(f)) || read(P(f)) !== t) writeFileSync(P(f), t); };
  put('index.html', join(r.out)); for (const [f, t] of r.out) put(f, t + '\n');
  put('frontend/order.txt', '# The files that make up index.html, in page order. Add a new file on its own line where it belongs.\n' + [...r.out.keys()].join('\n') + '\n');
  put('frontend/.sync.json', JSON.stringify(Object.fromEntries([...r.out].map(([f, t]) => [f, hash(t)])), null, 0).replace(/,/g, ',\n') + '\n');
  console.log(`In step: ${r.out.size} files.`); return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2]; if (cmd !== 'sync' && cmd !== 'check') { console.log('Use: node tools/site.mjs sync   or   check'); process.exit(1); }
  process.exitCode = main(cmd, fileURLToPath(new URL('..', import.meta.url)));
}
