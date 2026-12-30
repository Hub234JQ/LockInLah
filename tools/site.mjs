/* index.html is one big page. Its code is kept in small files under frontend/ so people can find and edit it.
     node tools/site.mjs sync    copy changes both ways: frontend/ -> index.html, and index.html -> frontend/
     node tools/site.mjs check   say what is out of step, change nothing
   Every part of index.html starts with a line like  @file frontend/pages/music/player.js  inside a comment.
   frontend/order.txt lists the files in page order. frontend/.sync.json remembers each part as it was at the last sync. */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { build, readLazy, DOORS } from './page-parts.mjs';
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
  /* pages listed in frontend/lazy.txt: index.html keeps only part of their files (see tools/page-parts.mjs) */
  const lazy = existsSync(P('frontend/lazy.txt')) ? readLazy(read(P('frontend/lazy.txt')), order) : new Map();
  const made = f => lazy.has(f) || f === DOORS, plain = order.filter(f => !made(f));
  /* a part ends without a line break on the page; its file ends with one, like any other file */
  const files = new Map([...new Set([...order, ...page.keys()])].filter(f => existsSync(P(f))).map(f => [f, read(P(f)).replace(/\n$/, '')]));
  const base = existsSync(P('frontend/.sync.json')) ? JSON.parse(read(P('frontend/.sync.json'))) : {};
  /* a file just taken off lazy.txt: index.html still holds the part made from it, so the file is the newer copy */
  for (const [f, t] of page) if (!made(f) && files.has(f) && base['@page ' + f] === hash(t)) page.set(f, files.get(f));
  const without = m => new Map([...m].filter(([f]) => !made(f)));
  const r = merge(without(page), without(files), plain, base);
  const lost = order.filter(f => !page.has(f) && !files.has(f) && f !== DOORS); if (lost.length) throw new Error('Listed in frontend/order.txt but missing: ' + lost.join(', '));
  /* make the lazy parts from the newest code */
  const js = existsSync(P('frontend/js')) ? readdirSync(P('frontend/js')).filter(f => f.endsWith('.js')).map(f => read(P('frontend/js/' + f))) : [];
  const gen = lazy.size ? build(order.filter(f => f !== DOORS), f => lazy.has(f) ? files.get(f) : r.out.get(f) ?? '', lazy, js) : { kept: new Map(), parts: new Map(), doors: '' };
  const madePage = new Map([...gen.kept, ...(lazy.size ? [[DOORS, gen.doors]] : [])]);
  for (const [f, t] of madePage) {
    const was = page.get(f);
    if (was === undefined || was === t) continue;
    /* index.html changed inside a made part since the last sync, while its file did not: that edit belongs in the file */
    const handEdit = base['@page ' + f] ? hash(was) !== base['@page ' + f] : was !== files.get(f);
    if (handEdit && f !== DOORS && (!base[f] || base[f] === hash(files.get(f)))) r.clash.push(f + ' (index.html only holds part of this file, so edit ' + f + ' itself)');
    else r.toPage.push(f);
  }
  const partFiles = new Map([...gen.parts].map(([g, t]) => [`frontend/parts/${g}.js`, t]));
  const oldParts = existsSync(P('frontend/parts')) ? readdirSync(P('frontend/parts')).map(f => 'frontend/parts/' + f).filter(f => f !== DOORS && !partFiles.has(f)) : [];
  for (const [f, t] of partFiles) if (!existsSync(P(f)) || read(P(f)) !== t) r.toPage.push(f);
  if (lazy.size && (!existsSync(P(DOORS)) || read(P(DOORS)).replace(/\n$/, '') !== gen.doors) && !r.toPage.includes(DOORS)) r.toPage.push(DOORS);
  r.toPage.push(...oldParts);
  if (r.toPage.length) console.log('Newer in frontend: ' + r.toPage.join(', '));
  if (r.toFile.length) console.log('Newer in index.html: ' + (r.toFile.length > 12 ? r.toFile.length + ' files' : r.toFile.join(', ')));
  if (r.clash.length) { console.log('Changed in BOTH places, fix by hand first: ' + r.clash.join(', ')); return 1; }
  if (cmd === 'check') { if (!r.toPage.length && !r.toFile.length) console.log('index.html and frontend match.'); return 0; }
  const out = new Map();
  for (const f of [...order, ...r.out.keys()]) if (!out.has(f)) { const t = madePage.get(f) ?? r.out.get(f); if (t !== undefined) out.set(f, t); }
  const put = (f, t) => { mkdirSync(dirname(P(f)), { recursive: true }); if (!existsSync(P(f)) || read(P(f)) !== t) writeFileSync(P(f), t); };
  put('index.html', join(out));
  for (const [f, t] of out) if (!lazy.has(f)) put(f, t + '\n');
  for (const [f, t] of partFiles) put(f, t);
  for (const f of oldParts) unlinkSync(P(f));
  put('frontend/order.txt', '# The files that make up index.html, in page order. Add a new file on its own line where it belongs.\n' + [...out.keys()].join('\n') + '\n');
  const sums = Object.fromEntries([...out].map(([f, t]) => [f, hash(lazy.has(f) ? files.get(f) : t)]));
  for (const [f, t] of gen.kept) sums['@page ' + f] = hash(t);
  put('frontend/.sync.json', JSON.stringify(sums, null, 0).replace(/,/g, ',\n') + '\n');
  if (gen.stats?.length) console.log(`Load-when-opened pages: ${gen.stats.map(s => `${s.part} ${Math.round(s.moved / 1024)} KB`).join(', ')}.`);
  console.log(`In step: ${out.size} files.`); return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2]; if (cmd !== 'sync' && cmd !== 'check') { console.log('Use: node tools/site.mjs sync   or   check'); process.exit(1); }
  process.exitCode = main(cmd, fileURLToPath(new URL('..', import.meta.url)));
}
