/* Pages that load their code only when someone opens them (so the phone starts faster).
   frontend/lazy.txt lists them: a part name, then its files or folders. tools/site.mjs calls build() on every sync.
   For each listed file:
     - the lines other code needs straight away stay in index.html (state, start-up code, event listeners)
     - its functions move to frontend/parts/<part>.js, which the page fetches the first time one of them is used
     - each function other code calls gets a small stand-in ("door") in index.html. Calling the door loads the part first.
   Nothing to do by hand: edit the files in frontend/ as usual and run node tools/site.mjs sync. */
import { Parser } from './vendor/acorn.mjs';
import { createHash } from 'node:crypto';

export const DOORS = 'frontend/parts/doors.js';
const hash = t => createHash('sha1').update(t).digest('hex').slice(0, 10);

/* lazy.txt: "watch frontend/pages/watch/ frontend/pages/manga/actions.js -awStart". Folders take every file of order.txt inside them.
   -name keeps that function in index.html, for one the first screen runs. */
export function readLazy(text, order) {
  const map = new Map(), keep = new Set();
  for (const raw of text.split('\n')) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const [part, ...paths] = line.split(/\s+/);
    if (!/^[a-z0-9-]+$/.test(part)) throw new Error(`frontend/lazy.txt: bad part name "${part}"`);
    for (const p of paths) {
      if (p.startsWith('-')) { keep.add(p.slice(1)); continue; }
      const hits = order.filter(f => f.endsWith('.js') && (p.endsWith('/') ? f.startsWith(p) : f === p));
      if (!hits.length) throw new Error(`frontend/lazy.txt: ${p} matches no .js file in frontend/order.txt`);
      for (const f of hits) map.set(f, part);
    }
  }
  map.keep = keep;
  return map;
}

const parse = (src, file) => { try { return Parser.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: false }); } catch (e) { throw new Error(`${file} does not parse on its own (${e.message}). Each file in frontend/lazy.txt must hold whole statements.`); } };
const isFn = n => n && /^(ArrowFunctionExpression|FunctionExpression)$/.test(n.type);
const names = (p, out = []) => { if (!p) return out; if (p.type === 'Identifier') out.push(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(q => names(q.type === 'RestElement' ? q.argument : q.value, out)); else if (p.type === 'ArrayPattern') p.elements.forEach(q => names(q, out)); else if (p.type === 'AssignmentPattern') names(p.left, out); else if (p.type === 'RestElement') names(p.argument, out); return out; };
/* does running this value do anything (call, new, assign, await) other than build a value? Code inside functions does not count. */
function busy(n) {
  if (!n || typeof n !== 'object') return false;
  if (Array.isArray(n)) return n.some(busy);
  if (/Function/.test(n.type)) return false;
  if (/^(CallExpression|NewExpression|AssignmentExpression|UpdateExpression|AwaitExpression|YieldExpression|TaggedTemplateExpression|ImportExpression|ClassExpression)$/.test(n.type)) return true;
  for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end' && n[k] && typeof n[k] === 'object' && busy(n[k])) return true;
  return false;
}
/* names a statement calls straight away (not inside a function it only defines) */
function calls(n, out = new Set()) {
  if (!n || typeof n !== 'object') return out;
  if (Array.isArray(n)) { n.forEach(x => calls(x, out)); return out; }
  if (/Function/.test(n.type)) return out;
  if ((n.type === 'CallExpression' || n.type === 'NewExpression') && n.callee.type === 'Identifier') out.add(n.callee.name);
  for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end' && n[k] && typeof n[k] === 'object') calls(n[k], out);
  return out;
}
/* names a value reads (functions it only defines are skipped: they run later) */
function reads(n, out = new Set()) {
  if (!n || typeof n !== 'object') return out;
  if (Array.isArray(n)) { n.forEach(x => reads(x, out)); return out; }
  if (/Function/.test(n.type)) return out;
  if (n.type === 'Identifier') { out.add(n.name); return out; }
  if (n.type === 'MemberExpression') { reads(n.object, out); if (n.computed) reads(n.property, out); return out; }
  if (n.type === 'Property') { if (n.computed) reads(n.key, out); reads(n.value, out); return out; }
  for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end' && n[k] && typeof n[k] === 'object') reads(n[k], out);
  return out;
}
const BUILT = new Set('undefined NaN Infinity Object Array Math JSON Number String Boolean Date RegExp Symbol BigInt Map Set WeakMap WeakSet Promise Intl Error'.split(' '));
/* identifiers a text may use: skips ".name" (a property), keeps window.name and globalThis.name */
const used = text => new Set([...text.matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*|(?<=\b(?:window|globalThis|self)\.)[A-Za-z_$][\w$]*/g)].map(m => m[0]));
const semi = s => /[;}]\s*$/.test(s) ? s : s + ';';

/* order: files in page order. read(f): file text. others: texts that are not in index.html but may call the page (frontend/js/*.js).
   Returns { kept: Map(file -> text for index.html), parts: Map(part -> text), doors: text, stats } */
export function build(order, read, lazy, others = []) {
  const groups = new Map();
  for (const f of order) if (lazy.has(f)) { const g = lazy.get(f); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(f); }
  const info = new Map(); // file -> statements
  for (const f of lazy.keys()) {
    const src = read(f), ast = parse(src, f);
    info.set(f, ast.body.map(s => {
      let kind = 'keep', ns = [];
      if (s.type === 'FunctionDeclaration') { kind = 'fn'; ns = [s.id.name]; }
      else if (s.type === 'VariableDeclaration') { ns = s.declarations.flatMap(d => names(d.id)); kind = s.declarations.every(d => d.id.type === 'Identifier' && isFn(d.init)) ? 'fn' : busy(s.declarations.map(d => d.init)) ? 'keep' : 'data'; }
      else if (s.type === 'EmptyStatement') kind = 'drop';
      else if (s.type === 'ClassDeclaration') ns = [s.id.name];
      return { kind, ns, node: s, reads: kind === 'data' ? reads(s.declarations.map(d => d.init)) : null, start: s.start, end: s.end, src: src.slice(s.start, s.end), keep: kind === 'keep' || ns.some(n => lazy.keep?.has(n)) };
    }));
  }
  /* what the rest of the page uses: every file not in this part, plus frontend/js */
  const words = new Map(order.map(f => [f, used(read(f))])), otherWords = others.map(used);
  const outside = new Map();
  for (const [g, files] of groups) {
    const set = new Set();
    for (const f of order) if (!files.includes(f)) for (const w of words.get(f)) set.add(w);
    for (const ws of otherWords) for (const w of ws) set.add(w);
    outside.set(g, set);
  }
  /* keep a value in index.html when anything outside the part (or a kept line) uses it; repeat until nothing changes */
  for (const [g, files] of groups) {
    const out = outside.get(g);
    for (let changed = true; changed;) {
      changed = false;
      const now = new Set();
      for (const f of files) for (const s of info.get(f)) if (s.keep && !s.counted) { s.counted = true; for (const w of used(s.src)) out.add(w); if (s.kind !== 'fn' || s.startup) for (const c of calls(s.kind !== 'fn' ? s.node : s.node.type === 'FunctionDeclaration' ? s.node.body : s.node.declarations.map(d => d.init.body))) now.add(c); changed = true; }
      /* a function that kept code calls straight away at start-up stays too */
      for (const f of files) for (const s of info.get(f)) if (s.kind === 'fn' && !s.keep && s.ns.some(n => now.has(n))) { s.keep = s.startup = true; changed = true; }
      /* a value moves only when building it reads nothing but fixed values that move too. Then a part can start at any
         moment, even half way through start-up, and nothing it builds depends on what the page has done so far. */
      const moving = new Set(files.flatMap(f => info.get(f).filter(s => s.kind === 'data' && !s.keep).flatMap(s => s.ns)));
      for (const f of files) for (const s of info.get(f)) if (s.kind === 'data' && !s.keep && (s.ns.some(n => out.has(n)) || [...s.reads].some(n => !BUILT.has(n) && !moving.has(n)))) { s.keep = true; changed = true; }
    }
  }
  const kept = new Map(), parts = new Map(), doors = [], stats = [];
  for (const [g, files] of groups) {
    const out = outside.get(g), exported = [];
    let body = `/* Made by tools/site.mjs from the files below (listed in frontend/lazy.txt). Do not edit this file: edit those files, then run node tools/site.mjs sync. */\n`;
    let movedBytes = 0, keptBytes = 0;
    for (const f of files) {
      const src = read(f), st = info.get(f);
      let text = '', at = 0;
      for (const s of st) {
        if (s.keep) { text += src.slice(at, s.start) + ';'; at = s.end; keptBytes += s.src.length; }
        if (s.kind === 'fn' && !s.keep) for (const n of s.ns) if (out.has(n)) exported.push([n, s]);
      }
      text += src.slice(at);
      movedBytes += text.length;
      body += `/*@from ${f}*/\n${text.replace(/\n?$/, '\n')}`;
      kept.set(f, `/* The rest of this file loads only when needed: see frontend/lazy.txt */\n` + st.filter(s => s.keep).map(s => semi(s.src)).join('\n'));
    }
    body += `;({${exported.map(([n]) => n).join(',')}})\n//# sourceURL=lil-part-${g}.js\n`;
    /* the last line names the version, so a page left open across an update can tell the part is newer than itself */
    parts.set(g, body + `/*v=${hash(body)}*/\n`);
    const url = `./frontend/parts/${g}.js?v=${hash(body)}`;
    doors.push(`LIL_PARTS.set('${g}','${url}');`);
    /* a function declaration is also a window name, a const is not: the stand-in must match, or window.name changes */
    for (const [n, s] of exported) doors.push(`${s.node.type === 'FunctionDeclaration' ? `function ${n}()` : `const ${n}=function()`}{return lilPartNeed('${g}').${n}.apply(this,arguments)}`);
    stats.push({ part: g, files: files.length, moved: movedBytes, kept: keptBytes, doors: exported.length });
  }
  const doorText = `/* Made by tools/site.mjs: a stand-in for each function of a lazy page that other code calls. Calling it loads that page's code first. */\n` + doors.join('\n');
  return { kept, parts, doors: doorText, stats };
}
