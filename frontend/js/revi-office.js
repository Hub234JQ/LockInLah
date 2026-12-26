/* Changing Word, PowerPoint and Excel files in place.
   These files are zips of XML. Only the words, cells or slides that must change are touched; every other byte stays as it was,
   so styles, pictures, tables and charts survive. Nothing here uses the page or the network, so node can test it. */
(function (root) {
  'use strict';
  /* ---------- XML that comes out exactly as it went in ---------- */
  const TOKEN = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<![^>]*>|<\/([^\s>]+)\s*>|<([^\s\/>]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|[^<]+/g;
  function parse(src) {
    const top = { n: '#', a: '', c: [] }; let at = top; TOKEN.lastIndex = 0;
    for (let m; (m = TOKEN.exec(src));) {
      if (m[1]) { if (at.n !== m[1]) throw Error('This file is damaged (' + m[1] + ').'); at = at.p; }
      else if (m[2]) { const e = { n: m[2], a: m[3], c: [], p: at }; at.c.push(e); if (!m[4]) at = e; else e.s = 1; }
      else at.c.push({ t: m[0], p: at });
    }
    if (at !== top) throw Error('This file is damaged.');
    return top;
  }
  const xml = e => e.t != null ? e.t : e.n === '#' ? e.c.map(xml).join('') : e.s && !e.c.length ? `<${e.n}${e.a}/>` : `<${e.n}${e.a}>${e.c.map(xml).join('')}</${e.n}>`;
  const dec = s => String(s).replace(/&(#x[\da-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (m, k) => k[0] === '#' ? String.fromCodePoint(/^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1)) : { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[k.toLowerCase()]);
  const enc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), encA = s => enc(s).replace(/"/g, '&quot;');
  const attr = (e, k) => { const m = e && new RegExp(`(?:^|\\s)${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(e.a); return m ? dec(m[1] ?? m[2]) : null; };
  function setAttr(e, k, v) {
    const r = new RegExp(`(^|\\s)${k}\\s*=\\s*(?:"[^"]*"|'[^']*')`);
    if (v == null) e.a = e.a.replace(r, ''); else if (r.test(e.a)) e.a = e.a.replace(r, (m, s) => `${s}${k}="${encA(v)}"`); else e.a = e.a.replace(/\s*$/, '') + ` ${k}="${encA(v)}"`;
  }
  const kids = (e, n) => e ? e.c.filter(x => x.n === n) : [], kid = (e, n) => e?.c.find(x => x.n === n);
  function all(e, n, out = []) { for (const x of e?.c || []) if (x.n) { if (x.n === n) out.push(x); all(x, n, out); } return out; }
  const text = e => e.t != null ? (e.t.startsWith('<![CDATA[') ? e.t.slice(9, -3) : e.t[0] === '<' ? '' : dec(e.t)) : e.c.map(text).join('');
  const make = src => { const e = parse(src).c[0]; e.p = null; return e; };
  const put = (parent, at, ...list) => { for (const e of list) e.p = parent; parent.c.splice(at, 0, ...list); };
  const after = (e, ...list) => put(e.p, e.p.c.indexOf(e) + 1, ...list);
  const cut = e => { const i = e.p ? e.p.c.indexOf(e) : -1; if (i >= 0) e.p.c.splice(i, 1); e.p = null; };
  const clone = e => make(xml(e));
  const up = (e, n) => { for (let x = e.p; x; x = x.p) if (x.n === n) return x; return null; };
  const setText = (e, s) => { e.c = s === '' ? [] : [{ t: enc(s), p: e }]; };
  const rootOf = d => d.c.find(e => e.n);
  /* the short name a file uses for the main Word, PowerPoint or Excel words ("w:" most of the time) */
  function prefix(d, re) { const m = [...rootOf(d).a.matchAll(/xmlns(?::([\w.-]+))?\s*=\s*["']([^"']+)["']/g)].find(x => re.test(x[2])); return m?.[1] ? m[1] + ':' : ''; }

  /* ---------- the zip ---------- */
  async function open(JSZip, data) {
    let zip; try { zip = await JSZip.loadAsync(data); } catch { throw Error('This file cannot be opened. It may be damaged or locked with a password.'); }
    const now = new Map(), was = new Map();
    for (const [p, f] of Object.entries(zip.files)) if (!f.dir && /\.(?:xml|rels)$/i.test(p)) { const s = await f.async('string'); now.set(p, s); was.set(p, s); }
    return pack(now, was, zip);
  }
  /* parts = the XML files by their path. Tests give a plain Map */
  function pack(now, was = new Map(now), zip = null) {
    const docs = new Map();
    const pkg = {
      zip, has: p => now.has(p) || !!zip?.file(p), names: () => [...new Set([...now.keys(), ...Object.keys(zip?.files || {}).filter(p => !zip.files[p].dir)])].filter(p => !gone.has(p)),
      doc: p => { if (!docs.has(p)) { if (!now.has(p)) return null; docs.set(p, parse(now.get(p))); } return docs.get(p); },
      raw: p => docs.has(p) ? xml(docs.get(p)) : now.get(p), set: (p, s) => { docs.delete(p); gone.delete(p); now.set(p, s); }, drop: p => { docs.delete(p); now.delete(p); gone.add(p); },
      changed: () => [...now.keys()].filter(p => pkg.raw(p) !== was.get(p)), gone: () => [...gone].filter(p => was.has(p) || zip?.file(p)),
      async blob(type) { for (const p of pkg.changed()) zip.file(p, pkg.raw(p)); for (const p of gone) zip.remove(p); return zip.generateAsync({ type: 'blob', mimeType: type, compression: 'DEFLATE' }); },
    }, gone = new Set();
    return pkg;
  }
  const relsOf = p => p.replace(/([^/]+)$/, '_rels/$1.rels'), dirOf = p => p.replace(/[^/]*$/, '');
  const join = (base, t) => { if (t[0] === '/') return t.slice(1); const out = dirOf(base).split('/').filter(Boolean); for (const s of t.split('/')) if (s === '..') out.pop(); else if (s !== '.') out.push(s); return out.join('/'); };
  const rels = (pkg, p) => all(pkg.doc(relsOf(p)) || { c: [] }, 'Relationship').map(e => ({ e, id: attr(e, 'Id'), type: (attr(e, 'Type') || '').split('/').pop(), out: attr(e, 'TargetMode') === 'External', target: attr(e, 'TargetMode') === 'External' ? attr(e, 'Target') : join(p, attr(e, 'Target') || '') }));
  function addRel(pkg, p, type, target) {
    const r = relsOf(p); if (!pkg.has(r)) pkg.set(r, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>');
    const top = rootOf(pkg.doc(r)), used = new Set(kids(top, 'Relationship').map(e => attr(e, 'Id'))); let n = 1; while (used.has('rId' + n)) n++;
    put(top, top.c.length, make(`<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${encA(target)}"/>`)); top.s = 0; return 'rId' + n;
  }
  function typeOf(pkg, p, type) {
    const top = rootOf(pkg.doc('[Content_Types].xml')), old = kids(top, 'Override').find(e => attr(e, 'PartName') === '/' + p);
    if (type === null) { if (old) cut(old); return; }
    if (type === undefined) return attr(old, 'ContentType');
    if (old) setAttr(old, 'ContentType', type); else put(top, top.c.length, make(`<Override PartName="/${encA(p)}" ContentType="${type}"/>`));
  }

  /* ---------- the words of one paragraph (Word and PowerPoint) ---------- */
  const words = s => s.match(/\s+|[\p{L}\p{N}_'’]+|[^\s\p{L}\p{N}_]/gu) || [];
  /* what changed between two texts, as pieces [from, to, new words] of the old text. Words that stay are never touched, so their bold stays */
  function hunks(a, b) {
    if (a === b) return [];
    const x = words(a), y = words(b); let s = 0; while (s < x.length && s < y.length && x[s] === y[s]) s++;
    let e = 0; while (e < x.length - s && e < y.length - s && x[x.length - 1 - e] === y[y.length - 1 - e]) e++;
    const X = x.slice(s, x.length - e), Y = y.slice(s, y.length - e), len = l => l.reduce((n, w) => n + w.length, 0), base = len(x.slice(0, s));
    if (!X.length || !Y.length || X.length * Y.length > 1e6) return [[base, base + len(X), Y.join('')]];
    const w = Y.length + 1, T = new Uint16Array((X.length + 1) * w); for (let i = X.length - 1; i >= 0; i--) for (let j = Y.length - 1; j >= 0; j--) T[i * w + j] = X[i] === Y[j] ? T[(i + 1) * w + j + 1] + 1 : Math.max(T[(i + 1) * w + j], T[i * w + j + 1]);
    const out = []; let i = 0, j = 0, at = base, cur = null; const flush = () => { if (cur) out.push(cur); cur = null; };
    while (i < X.length || j < Y.length) {
      if (i < X.length && j < Y.length && X[i] === Y[j]) { flush(); at += X[i].length; i++; j++; continue; }
      cur ||= [at, at, '']; if (j < Y.length && (i >= X.length || T[i * w + j + 1] >= T[(i + 1) * w + j])) cur[2] += Y[j++]; else { at += X[i++].length; cur[1] = at; }
    }
    flush();
    /* a lone space between two changes belongs to both of them */
    const merged = []; for (const h of out) { const p = merged.at(-1), gap = p && a.slice(p[1], h[0]); if (p && /^\s*$/.test(gap)) { p[2] += gap + h[2]; p[1] = h[1]; } else merged.push(h); }
    return merged;
  }
  /* kind 'docx': W = 'w:'. kind 'pptx': W = 'a:' */
  function leaves(p, W, kind) {
    const out = []; let field = 0;
    const go = e => { for (const x of e.c) { if (!x.n) continue; const n = x.n;
      if (kind === 'pptx') { if (n === W + 'r') { const t = kid(x, W + 't'); if (t) out.push({ e: t, run: x, s: text(t) }); } else if (n === W + 'br') out.push({ e: x, s: '\n', mark: 1 }); else if (n === W + 'fld') out.push({ e: x, s: '\ufffc', mark: 1, keep: 1 }); continue; }
      if (n === W + 'r') { for (const c of x.c) { if (c.n === W + 'fldChar') { const k = attr(c, W + 'fldCharType'); field = k === 'begin' ? 1 : k === 'separate' ? 2 : 0; } else if (field === 1) continue; else if (c.n === W + 't') out.push({ e: c, run: x, s: text(c) }); else if (c.n === W + 'tab') out.push({ e: c, run: x, s: '\t', mark: 1 }); else if ((c.n === W + 'br' && !attr(c, W + 'type')) || c.n === W + 'cr') out.push({ e: c, run: x, s: '\n', mark: 1 }); } }
      else if ([W + 'hyperlink', W + 'ins', W + 'smartTag', W + 'moveTo', W + 'fldSimple', W + 'sdt', W + 'sdtContent', W + 'customXml'].includes(n)) go(x); } };
    go(p); return out;
  }
  const said = (p, W, kind) => leaves(p, W, kind).map(l => l.s).join('');
  /* new words for a paragraph; the look of the words around a change is kept */
  function rewrite(p, next, W, kind) {
    const L = leaves(p, W, kind), was = L.map(l => l.s).join(''); next = String(next).replace(/\r\n?/g, '\n'); if (was === next) return false;
    if (!L.some(l => !l.mark)) { // an empty paragraph, or one with only line breaks: write a first run
      if (!L.length) { const t = make(`<${W}t></${W}t>`), run = make(`<${W}r></${W}r>`), pr = kind === 'docx' ? kid(kid(p, W + 'pPr'), W + 'rPr') : kid(p, W + 'endParaRPr') || kid(p, W + 'pPr') && null; if (pr) { const c = clone(pr); c.n = W + 'rPr'; put(run, 0, c); } put(run, run.c.length, t); const end = kid(p, W + 'endParaRPr'); p.s = 0; put(p, end ? p.c.indexOf(end) : p.c.length, run); spread({ e: t, run }, next, W, kind); return true; }
    }
    const H = hunks(was, next); let pos = 0; for (const l of L) { l.a = pos; l.b = pos += l.s.length; l.now = l.s; }
    for (const [from, to, ins] of H.reverse()) {
      for (const l of L) if (!l.keep && l.a < to && l.b > from) { if (l.mark) l.off = 1; else l.now = l.now.slice(0, Math.max(0, from - l.a)) + l.now.slice(Math.min(l.s.length, to - l.a)); }
      if (!ins) continue;
      const live = L.filter(l => !l.mark), home = (to > from && live.find(l => l.a <= from && l.b > from)) || (to > from && live.find(l => l.a >= from && l.a < to)) || live.find(l => l.a < from && l.b >= from) || live.find(l => l.a >= from) || live.at(-1);
      if (!home) continue; const at = Math.min(Math.max(0, from - home.a), home.now.length); home.now = home.now.slice(0, at) + ins + home.now.slice(at);
    }
    for (const l of L) { if (l.off) cut(l.e); else if (!l.mark && l.now !== l.s) spread(l, l.now, W, kind); }
    return true;
  }
  /* write one run's words; line breaks and tabs are separate marks */
  function spread(l, s, W, kind) {
    if (kind === 'pptx') {
      const parts = s.replace(/\t/g, ' ').split('\n'), pr = kid(l.run, W + 'rPr'); setText(l.e, parts[0]); let at = l.run;
      for (const t of parts.slice(1)) { const br = make(`<${W}br>${pr ? xml(pr) : ''}</${W}br>`), r = clone(l.run); setText(kid(r, W + 't'), t); after(at, br, r); at = r; }
      return;
    }
    const bits = s.split(/([\n\t])/), first = bits.shift(), write = (e, t) => { setText(e, t); setAttr(e, 'xml:space', /^\s|\s$|\s\s/.test(t) ? 'preserve' : null); }; write(l.e, first); let at = l.e;
    for (const b of bits) { if (!b) continue; const e = b === '\n' ? make(`<${W}br/>`) : b === '\t' ? make(`<${W}tab/>`) : make(`<${W}t></${W}t>`); if (b !== '\n' && b !== '\t') write(e, b); after(at, e); at = e; }
  }
  /* find and replace inside one paragraph. Returns how many were changed */
  function swap(p, re, to, W, kind, once) { const was = said(p, W, kind); let n = 0; const next = was.replace(re, m => once && n ? m : (n++, typeof to === 'function' ? to(m) : to)); if (n && next !== was) rewrite(p, next, W, kind); return next === was ? 0 : n; }
  const findRe = (find, exact) => new RegExp((/^[\p{L}\p{N}_]/u.test(find) ? '(?<![\\p{L}\\p{N}_])' : '') + find.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’‘]/g, "['’‘]").replace(/["“”]/g, '["“”]').replace(/\s+/g, '\\s+') + (/[\p{L}\p{N}_]$/u.test(find.trim()) ? '(?![\\p{L}\\p{N}_])' : ''), exact ? 'gu' : 'giu');

  /* the look of runs. The order of the settings inside a run is fixed by the file format */
  const ORDER = { docx: 'rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign'.split(' ') };
  const COLORS = { red: 'C00000', green: '2E7D32', blue: '1F5FBF', yellow: 'FFEB3B', orange: 'E67300', purple: '7030A0', pink: 'E83E8C', black: '000000', white: 'FFFFFF', grey: '7F7F7F', gray: '7F7F7F', brown: '7B4B2A', teal: '00857C', navy: '1F3864' };
  const colour = c => { const s = String(c || '').trim().toLowerCase().replace(/^(?:light|dark|bright) /, ''); return COLORS[s] || (/^#?[\da-f]{6}$/i.test(s) ? s.replace('#', '').toUpperCase() : /^#?[\da-f]{3}$/i.test(s) ? [...s.replace('#', '')].map(x => x + x).join('').toUpperCase() : null); };
  function style(run, f, W, kind) {
    let pr = kid(run, W + 'rPr'); if (!pr) { pr = make(`<${W}rPr></${W}rPr>`); put(run, 0, pr); } pr.s = 0;
    if (kind === 'pptx') {
      const flag = (k, v) => { if (v != null) setAttr(pr, k, v ? '1' : '0'); }; flag('b', f.bold); flag('i', f.italic); if (f.underline != null) setAttr(pr, 'u', f.underline ? 'sng' : 'none'); if (f.size) setAttr(pr, 'sz', Math.round(f.size * 100));
      if (f.color) { for (const n of ['solidFill', 'gradFill', 'noFill']) { const o = kid(pr, W + n); if (o) cut(o); } put(pr, kid(pr, W + 'ln') ? 1 : 0, make(`<${W}solidFill><${W}srgbClr val="${f.color}"/></${W}solidFill>`)); }
      if (f.highlight) { const o = kid(pr, W + 'highlight'); if (o) cut(o); const i = pr.c.findLastIndex(x => /(?:ln|Fill|effectLst|effectDag)$/.test(x.n || '')); put(pr, i + 1, make(`<${W}highlight><${W}srgbClr val="${COLORS[f.highlight] || 'FFFF00'}"/></${W}highlight>`)); }
      return;
    }
    const want = (n, a) => { const o = kid(pr, W + n); if (o) cut(o); if (a === null) return; const rank = ORDER.docx.indexOf(n), i = pr.c.findIndex(x => x.n && ORDER.docx.indexOf(x.n.slice(W.length)) > rank); put(pr, i < 0 ? (kid(pr, W + 'rPrChange') ? pr.c.indexOf(kid(pr, W + 'rPrChange')) : pr.c.length) : i, make(`<${W}${n}${a}/>`)); };
    for (const [k, n] of [['bold', 'b'], ['italic', 'i']]) if (f[k] != null) want(n, f[k] ? '' : ` ${W}val="0"`);
    if (f.underline != null) want('u', ` ${W}val="${f.underline ? 'single' : 'none'}"`); if (f.color) want('color', ` ${W}val="${f.color}"`); if (f.size) { want('sz', ` ${W}val="${Math.round(f.size * 2)}"`); want('szCs', ` ${W}val="${Math.round(f.size * 2)}"`); }
    if (f.highlight) want('highlight', ` ${W}val="${{ yellow: 'yellow', green: 'green', blue: 'cyan', pink: 'magenta', red: 'red', orange: 'yellow', purple: 'magenta', grey: 'lightGray', gray: 'lightGray' }[f.highlight] || 'yellow'}"`);
  }
  /* cut the runs so that [from, to) of the paragraph is made of whole runs, and give those back */
  function runsIn(p, from, to, W, kind) {
    for (const edge of [from, to]) { let pos = 0; for (const l of leaves(p, W, kind)) { const a = pos; pos += l.s.length; if (l.mark || edge <= a || edge >= pos) continue;
      const r = clone(l.run), i = l.run.c.indexOf(l.e), t2 = r.c[i]; const write = (e, s) => { setText(e, s); if (kind === 'docx') setAttr(e, 'xml:space', /^\s|\s$/.test(s) ? 'preserve' : null); };
      write(t2, l.s.slice(edge - a)); write(l.e, l.s.slice(0, edge - a)); r.c = r.c.filter((x, j) => x.n === W + 'rPr' || j >= i); l.run.c = l.run.c.filter((x, j) => j <= i); after(l.run, r); break; } }
    const out = []; let pos = 0; for (const l of leaves(p, W, kind)) { const a = pos; pos += l.s.length; if (!l.mark && l.s && a >= from && pos <= to && !out.includes(l.run)) out.push(l.run); } return out;
  }
  function format(p, f, W, kind) {
    const s = said(p, W, kind); let n = 0;
    if (f.find) { const re = findRe(f.find); const spots = [...s.matchAll(re)].map(m => [m.index, m.index + m[0].length]).reverse(); for (const [a, b] of spots) { for (const r of runsIn(p, a, b, W, kind)) style(r, f, W, kind); n++; } }
    else for (const r of new Set(leaves(p, W, kind).filter(l => l.run).map(l => l.run))) { style(r, f, W, kind); n = 1; }
    if (f.align && !f.find) { let pr = kid(p, W + 'pPr'); if (!pr) { pr = make(`<${W}pPr></${W}pPr>`); put(p, 0, pr); } pr.s = 0; n = 1;
      if (kind === 'pptx') setAttr(pr, 'algn', { left: 'l', center: 'ctr', right: 'r', justify: 'just' }[f.align]);
      else { const o = kid(pr, W + 'jc'); if (o) cut(o); const late = /(?:textDirection|textAlignment|textboxTightWrap|outlineLvl|divId|cnfStyle|rPr|sectPr|pPrChange)$/, i = pr.c.findIndex(x => late.test(x.n || '')); put(pr, i < 0 ? pr.c.length : i, make(`<${W}jc ${W}val="${f.align === 'justify' ? 'both' : f.align}"/>`)); } }
    return n;
  }
  const tidyFormat = o => { const f = {}; for (const k of ['bold', 'italic', 'underline']) if (typeof o[k] === 'boolean') f[k] = o[k]; if (o.color && colour(o.color)) f.color = colour(o.color); if (o.highlight) f.highlight = String(o.highlight).toLowerCase() in COLORS ? String(o.highlight).toLowerCase() : 'yellow'; const z = parseFloat(o.size); if (z >= 4 && z <= 200) f.size = z; if (/^(?:left|center|right|justify)$/.test(o.align)) f.align = o.align; if (o.find) f.find = String(o.find); return f; };

  /* ---------- Word ---------- */
  function word(pkg) {
    const main = rels(pkg, '').find(r => r.type === 'officeDocument')?.target || 'word/document.xml', d = pkg.doc(main); if (!d) throw Error('This Word file has no text part.');
    const W = prefix(d, /wordprocessingml(?:\/2006)?\/main/), kind = 'docx', styles = pkg.doc(join(main, 'styles.xml')), names = new Map(all(styles || { c: [] }, W + 'style').map(s => [attr(s, W + 'styleId'), attr(kid(s, W + 'name'), W + 'val') || '']));
    const styleNamed = re => [...names].find(([, n]) => re.test(n))?.[0];
    const parts = [[main, 'p'], ...rels(pkg, main).filter(r => /^(?:header|footer|footnotes|endnotes)$/.test(r.type)).map(r => [r.target, { header: 'h', footer: 'f', footnotes: 'n', endnotes: 'e' }[r.type]])].filter(([p]) => pkg.doc(p));
    const role = p => { const pr = kid(p, W + 'pPr'), id = attr(kid(pr, W + 'pStyle'), W + 'val'), n = (names.get(id) || id || '').toLowerCase(), m = /heading\s*(\d)/.exec(n); return m ? 'heading ' + m[1] : /^title$/.test(n) ? 'title' : /subtitle/.test(n) ? 'subtitle' : kid(pr, W + 'numPr') || /list/.test(n) ? 'bullet' : ''; };
    /* every paragraph that shows words, in reading order. Text boxes are stored twice (new and old way), so the second copy follows the first */
    function blocks(blank) {
      const out = [], count = {}; let tables = 0; const T = new Map();
      for (const [path, k] of parts) {
        const walk = (e, tc, twinOf) => { const list = []; for (const x of e.c) { if (!x.n) continue;
          if (x.n === W + 'tbl') { T.set(x, ++tables); }
          if (x.n === 'mc:AlternateContent') { const a = kid(x, 'mc:Choice'), b = kid(x, 'mc:Fallback'), one = a ? walk(a, tc) : [], two = b ? walk(b, tc, 1) : []; if (one.length === two.length) one.forEach((q, i) => { q.twin = two[i].e; }); if (!twinOf) list.push(...one); else list.push(...one); continue; }
          if (x.n === W + 'p') { const q = { e: x, path, k, tc }; list.push(q); if (/<(?:[\w.-]+:)?txbxContent/.test(xml(x))) list.push(...walk(x, tc, twinOf)); continue; }
          if (/(?:footnote|endnote)$/.test(x.n) && attr(x, W + 'type')) continue;
          list.push(...walk(x, x.n === W + 'tc' ? x : tc, twinOf)); } return list; };
        const list = walk(rootOf(pkg.doc(path)));
        for (const q of list) { q.id = k + (count[k] = (count[k] || 0) + 1); q.text = said(q.e, W, kind).replace(/\ufffc/g, ''); q.role = k === 'h' ? 'page header' : k === 'f' ? 'page footer' : k === 'n' || k === 'e' ? 'footnote' : role(q.e);
          if (q.tc) { const tr = q.tc.p, tb = up(q.tc, W + 'tbl'); q.table = T.get(tb); q.row = all(tb, W + 'tr').indexOf(tr) + 1; q.col = kids(tr, W + 'tc').indexOf(q.tc) + 1; q.role = `table ${q.table} row ${q.row} col ${q.col}`; } out.push(q); }
      }
      return blank ? out : out.filter(q => q.text.trim());
    }
    let list = blocks(true); const find = id => list.find(q => q.id === String(id)), set = (q, s) => { const ok = rewrite(q.e, s, W, kind); if (ok && q.twin) rewrite(q.twin, s, W, kind); return ok; };
    const fields = p => all(p, W + 'fldChar').reduce((n, f) => n + ({ begin: 1, end: -1 }[attr(f, W + 'fldCharType')] || 0), 0);
    const newPara = (text, like, bold) => { const q = make(`<${W}p></${W}p>`), pr = like && kid(like, W + 'pPr'); if (pr) { const c = clone(pr); for (const n of ['sectPr', 'rPr', 'pageBreakBefore', 'pPrChange']) { const o = kid(c, W + n); if (o) cut(o); } put(q, 0, c); } const r = make(`<${W}r><${W}t></${W}t></${W}r>`), rp = like && leaves(like, W, kind).find(l => l.run && l.s.trim())?.run; if (rp && kid(rp, W + 'rPr')) put(r, 0, clone(kid(rp, W + 'rPr'))); if (bold) style(r, bold, W, kind); put(q, q.c.length, r); spread({ e: kid(r, W + 't'), run: r }, text, W, kind); return q; };
    function shaped(kindOf, near) { // a paragraph of this file to copy the look from
      const body = list.filter(q => q.k === 'p' && !q.tc && q.text.trim()), i = near ? body.indexOf(near) : -1, close = f => body.slice(0, i + 1).reverse().find(f) || body.find(f);
      if (kindOf === 'heading') return close(q => /^heading/.test(q.role))?.e || null; if (kindOf === 'bullet') return close(q => q.role === 'bullet')?.e || null;
      return close(q => !q.role && q.text.length > 30)?.e || close(q => !q.role)?.e || null;
    }
    function styled(kindOf, text, near) {
      const like = kindOf === 'same' && near ? near.e : shaped(kindOf, near); if (like) return newPara(text, like);
      const id = kindOf === 'heading' ? styleNamed(/^heading 1$/i) : kindOf === 'bullet' ? styleNamed(/^list bullet$/i) : null, q = newPara(kindOf === 'bullet' && !id ? '• ' + text : text, null, kindOf === 'heading' && !id ? { bold: true, size: 14 } : null);
      if (id) put(q, 0, make(`<${W}pPr><${W}pStyle ${W}val="${encA(id)}"/></${W}pPr>`)); return q;
    }
    const tableOf = n => { const seen = [...new Set(list.filter(q => q.tc && q.k === 'p').map(q => up(q.tc, W + 'tbl')))]; return seen[(n || 1) - 1]; };
    const cellText = (tc, s) => { const ps = kids(tc, W + 'p'); if (!ps.length) { put(tc, tc.c.length, make(`<${W}p></${W}p>`)); return cellText(tc, s); } rewrite(ps[0], s, W, kind); ps.slice(1).forEach(cut); };
    return {
      kind, blocks: () => list.filter(q => q.text.trim()), all: () => list, refresh: () => { list = blocks(true); },
      title: () => list.find(q => q.k === 'p' && q.role === 'title' && q.text.trim()) || list.find(q => q.k === 'p' && !q.tc && q.text.trim()),
      set: (id, s) => { const q = find(id); return !!q && set(q, s); },
      swap: (find, to, o = {}) => { let n = 0; const re = findRe(find, o.exact); for (const q of list) { if (o.once && n) break; if (o.id && q.id !== o.id) continue; const k = swap(q.e, re, to, W, kind, o.once); if (k && q.twin) swap(q.twin, re, to, W, kind, o.once); n += k; } return n; },
      insert: (id, s, how = 'same') => { const q = id === 'end' ? null : find(id), body = kid(rootOf(d), W + 'body'); let near = q; if (!near) near = list.filter(x => x.k === 'p' && !x.tc && x.e.p === body).at(-1); let at = near?.e || null;
        const isStart = id === 'start'; const lines = String(s).split(/\n+/).filter(x => x.trim()); let n = 0;
        for (const line of lines) { const p = styled(how === 'same' && near?.tc ? 'same' : how, line, near); if (isStart && !n) put(body, 0, p); else if (at) after(at, p); else { const sect = kid(body, W + 'sectPr'); put(body, sect ? body.c.indexOf(sect) : body.c.length, p); } at = p; n++; } return n; },
      remove: id => { const q = find(id); if (!q) return false; const p = q.e;
        if (fields(p) || kid(kid(p, W + 'pPr'), W + 'sectPr') || (q.tc && kids(q.tc, W + 'p').length === 1)) return rewrite(p, '', W, kind);
        const keep = p.c.filter(x => /(?:bookmarkStart|bookmarkEnd|commentRangeStart|commentRangeEnd)$/.test(x.n || '')); if (keep.length) after(p, ...keep); cut(p); if (q.twin) cut(q.twin); return true; },
      format: (id, o) => { const f = tidyFormat(o); if (!Object.keys(f).some(k => k !== 'find')) return 0; let n = 0; for (const q of id === 'all' ? list : [find(id)].filter(Boolean)) { const k = format(q.e, f, W, kind); if (k && q.twin) format(q.twin, f, W, kind); n += k; } return n; },
      tables: () => [...new Set(list.filter(q => q.tc && q.k === 'p').map(q => up(q.tc, W + 'tbl')))].map(t => all(t, W + 'tr').filter(r => up(r, W + 'tbl') === t).map(r => kids(r, W + 'tc').map(c => all(c, W + 'p').map(p => said(p, W, kind)).join('\n')))),
      addRow: (n, cells, at) => { const t = tableOf(n); if (!t) return false; const rows = kids(t, W + 'tr'), from = rows[(at || rows.length) - 1] || rows.at(-1), r = clone(from), head = kid(r, W + 'trPr'); if (head) { const h = kid(head, W + 'tblHeader'); if (h) cut(h); } for (const e of [r, ...all(r, W + 'p')]) { setAttr(e, 'w14:paraId', null); setAttr(e, 'w14:textId', null); } kids(r, W + 'tc').forEach((c, i) => cellText(c, String(cells[i] ?? ''))); after(from, r); return true; },
      dropRow: (n, row) => { const t = tableOf(n), rows = t ? kids(t, W + 'tr') : []; if (!rows[row - 1] || rows.length < 2) return false; cut(rows[row - 1]); return true; },
      addTable: (id, rows) => { const near = id && id !== 'end' ? find(id) : null, wide = Math.max(...rows.map(r => r.length)), grid = styleNamed(/^table grid$/i), edge = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(x => `<${W}${x} ${W}val="single" ${W}sz="4" ${W}space="0" ${W}color="A6A6A6"/>`).join('');
        const t = make(`<${W}tbl><${W}tblPr>${grid ? `<${W}tblStyle ${W}val="${encA(grid)}"/>` : ''}<${W}tblW ${W}w="5000" ${W}type="pct"/>${grid ? '' : `<${W}tblBorders>${edge}</${W}tblBorders>`}</${W}tblPr><${W}tblGrid>${Array(wide).fill(`<${W}gridCol ${W}w="${Math.floor(9000 / wide)}"/>`).join('')}</${W}tblGrid>${rows.map((r, i) => `<${W}tr>${Array.from({ length: wide }, (_, c) => `<${W}tc><${W}tcPr><${W}tcW ${W}w="${Math.floor(9000 / wide)}" ${W}type="dxa"/></${W}tcPr><${W}p><${W}r>${i ? '' : `<${W}rPr><${W}b/></${W}rPr>`}<${W}t xml:space="preserve">${enc(r[c] ?? '')}</${W}t></${W}r></${W}p></${W}tc>`).join('')}</${W}tr>`).join('')}</${W}tbl>`);
        const body = kid(rootOf(d), W + 'body'), gap = make(`<${W}p></${W}p>`); let e = near?.e; while (e && e.p !== body) e = e.p; if (!e) e = body.c.filter(x => x.n && x.n !== W + 'sectPr').at(-1); if (e) after(e, ...(e.n === W + 'tbl' ? [make(`<${W}p></${W}p>`)] : []), t, gap); else { const sect = kid(body, W + 'sectPr'); put(body, sect ? body.c.indexOf(sect) : body.c.length, t, gap); } return true; },
    };
  }

  /* ---------- PowerPoint ---------- */
  const SLIDE = 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml';
  function deck(pkg) {
    const main = rels(pkg, '').find(r => r.type === 'officeDocument')?.target || 'ppt/presentation.xml', d = pkg.doc(main); if (!d) throw Error('This PowerPoint file has no slides part.');
    const P = prefix(d, /presentationml(?:\/2006)?\/main/), kind = 'pptx', top = rootOf(d);
    const order = () => kids(kid(top, P + 'sldIdLst'), P + 'sldId').map(e => ({ e, id: attr(e, 'id'), rid: attr(e, 'r:id'), path: rels(pkg, main).find(r => r.id === attr(e, 'r:id'))?.target })).filter(s => pkg.doc(s.path));
    const A = () => { const s = order()[0]; return s ? prefix(pkg.doc(s.path), /drawingml(?:\/2006)?\/main/) || 'a:' : 'a:'; }, W = A();
    const holder = sp => attr(all(sp, P + 'ph')[0], 'type') || (all(sp, P + 'ph')[0] ? 'body' : '');
    function blocks() {
      const out = []; order().forEach((s, i) => { let n = 0; const add = (e, role, path) => { for (const p of e) out.push({ e: p, id: `s${i + 1}.${++n}`, slide: i + 1, path, role: typeof role === 'function' ? role(p) : role, text: said(p, W, kind).replace(/\ufffc/g, '') }); };
        const tree = all(pkg.doc(s.path), P + 'spTree')[0], walk = e => { for (const x of e?.c || []) { if (x.n === P + 'sp') { const h = holder(x); add(all(kid(x, P + 'txBody') || { c: [] }, W + 'p'), /^(?:title|ctrTitle)$/.test(h) ? 'title' : h === 'subTitle' ? 'subtitle' : h === 'body' ? 'bullet' : h ? h : 'text', s.path); } else if (x.n === P + 'graphicFrame') { const t = all(x, W + 'tbl')[0]; if (t) kids(t, W + 'tr').forEach((r, a) => kids(r, W + 'tc').forEach((c, b) => add(all(c, W + 'p'), `table row ${a + 1} col ${b + 1}`, s.path))); } else if (x.n === P + 'grpSp') walk(x); else if (x.n === 'mc:AlternateContent') walk(kid(x, 'mc:Choice')); } }; walk(tree);
        const note = rels(pkg, s.path).find(r => r.type === 'notesSlide')?.target; if (note && pkg.doc(note)) for (const sp of all(pkg.doc(note), P + 'sp')) if (holder(sp) === 'body') add(all(sp, W + 'p'), 'speaker notes', note); });
      return out;
    }
    let list = blocks(); const find = id => list.find(q => q.id === String(id)), used = re => pkg.names().map(p => re.exec(p)?.[1]).filter(Boolean).map(Number);
    const newId = () => Math.max(255, ...kids(kid(top, P + 'sldIdLst'), P + 'sldId').map(e => +attr(e, 'id'))) + 1;
    /* named sections keep their own list of slides */
    const sections = () => all(d, 'p14:sldId');
    function place(rid, at) { const lst = kid(top, P + 'sldIdLst'), was = kids(lst, P + 'sldId'), id = newId(), e = make(`<${P}sldId id="${id}" r:id="${rid}"/>`), prev = was[at - 1]; if (prev) after(prev, e); else put(lst, 0, e); lst.s = 0;
      const near = prev || was[0], s = near && sections().find(x => attr(x, 'id') === attr(near, 'id')); if (s) after(s, make(`<p14:sldId id="${id}"/>`)); }
    const free = () => { const n = Math.max(0, ...used(/^ppt\/slides\/slide(\d+)\.xml$/)) + 1; return `ppt/slides/slide${n}.xml`; };
    const fill = (sp, lines, lvl) => { const body = kid(sp, P + 'txBody'); if (!body) return; const ps = kids(body, W + 'p'), like = ps[0] ? clone(ps[0]) : make(`<${W}p></${W}p>`); ps.forEach(cut); for (const l of lines.length ? lines : ['']) { const p = clone(like); rewrite(p, l, W, kind); put(body, body.c.length, p); } };
    return {
      kind, blocks: () => list.filter(q => q.text.trim()), all: () => list, refresh: () => { list = blocks(); }, slides: () => order().length,
      title: n => list.find(q => (!n || q.slide === n) && q.role === 'title' && q.text.trim()) || list.find(q => (!n || q.slide === n) && q.text.trim()),
      set: (id, s) => { const q = find(id); return !!q && rewrite(q.e, s, W, kind); },
      swap: (find, to, o = {}) => { let n = 0; const re = findRe(find, o.exact); for (const q of list) { if (o.once && n) break; if (o.id && q.id !== o.id) continue; if (o.slide && q.slide !== o.slide) continue; n += swap(q.e, re, to, W, kind, o.once); } return n; },
      insert: (id, s) => { const q = find(id); if (!q || /^table/.test(q.role)) return 0; let at = q.e, n = 0; for (const line of String(s).split(/\n+/).filter(x => x.trim())) { const p = clone(q.e); for (const l of leaves(p, W, kind)) if (l.keep) cut(l.e); rewrite(p, line, W, kind); after(at, p); at = p; n++; } return n; },
      remove: id => { const q = find(id); if (!q) return false; const box = q.e.p; if (kids(box, W + 'p').length < 2) return rewrite(q.e, '', W, kind); cut(q.e); return true; },
      format: (id, o) => { const f = tidyFormat(o); if (!Object.keys(f).some(k => k !== 'find')) return 0; const m = /^slide (\d+)$/.exec(id); let n = 0; for (const q of id === 'all' ? list : m ? list.filter(x => x.slide === +m[1]) : [find(id)].filter(Boolean)) n += format(q.e, f, W, kind); return n; },
      dropSlide: n => { const s = order()[n - 1]; if (!s || order().length < 2) return false; cut(s.e); sections().filter(x => attr(x, 'id') === s.id).forEach(cut); const r = rels(pkg, main).find(x => x.id === s.rid); if (r) cut(r.e);
        for (const c of all(d, P + 'custShow')) all(c, P + 'sld').filter(x => attr(x, 'r:id') === s.rid).forEach(cut);
        const note = rels(pkg, s.path).find(x => x.type === 'notesSlide')?.target; for (const p of [s.path, note].filter(Boolean)) { pkg.drop(p); if (pkg.has(relsOf(p))) pkg.drop(relsOf(p)); typeOf(pkg, p, null); }
        for (const p of pkg.names()) if (/^ppt\/slides\/_rels\//.test(p)) all(pkg.doc(p), 'Relationship').filter(e => attr(e, 'TargetMode') !== 'External' && join(p.replace('_rels/', '').replace(/\.rels$/, ''), attr(e, 'Target') || '') === s.path).forEach(e => { const owner = p.replace('_rels/', '').replace(/\.rels$/, ''), id = attr(e, 'Id'); all(pkg.doc(owner), W + 'hlinkClick').filter(h => attr(h, 'r:id') === id).forEach(cut); cut(e); }); return true; },
      moveSlide: (from, to) => { const s = order(), e = s[from - 1]?.e; if (!e || to < 1 || to > s.length || from === to) return false; const lst = e.p, rest = s.map(x => x.e).filter(x => x !== e); cut(e); if (to === 1) put(lst, lst.c.indexOf(rest[0]), e); else after(rest[to - 2], e);
        const x = sections().find(q => attr(q, 'id') === attr(e, 'id')), near = to === 1 ? rest[0] : rest[to - 2], y = near && sections().find(q => attr(q, 'id') === attr(near, 'id')); if (x && y) { cut(x); if (to === 1) put(y.p, y.p.c.indexOf(y), x); else after(y, x); } return true; },
      copySlide: n => { const s = order()[n - 1]; if (!s) return false; const R = rels(pkg, s.path); if (R.some(r => /chart|diagram|ole|package|control/i.test(r.type))) return false; const p = free(); pkg.set(p, pkg.raw(s.path)); const keep = pkg.has(relsOf(s.path)) ? parse(pkg.raw(relsOf(s.path))) : null; if (keep) { all(keep, 'Relationship').filter(e => /notesSlide$|comments$/.test(attr(e, 'Type') || '')).forEach(cut); pkg.set(relsOf(p), xml(keep)); } typeOf(pkg, p, SLIDE); place(addRel(pkg, main, 'slide', p.replace(/^ppt\//, '')), n); return true; },
      /* a new slide that uses the deck's own layout, so it looks like the rest */
      addSlide: (at, title, lines) => {
        const s = order(), layouts = pkg.names().filter(p => /^ppt\/slideLayouts\/[^/]+\.xml$/.test(p)), typeIs = p => attr(rootOf(pkg.doc(p)), 'type'), hasBody = p => { const h = all(pkg.doc(p), P + 'sp').map(holder); return h.some(x => /^(?:title|ctrTitle)$/.test(x)) && h.includes('body'); };
        const usedBy = s.map(x => rels(pkg, x.path).find(r => r.type === 'slideLayout')?.target).filter(Boolean), pick = usedBy.find(p => typeIs(p) === 'obj') || layouts.find(p => typeIs(p) === 'obj') || usedBy.find(p => typeIs(p) !== 'title' && hasBody(p)) || layouts.find(hasBody) || usedBy[0] || layouts[0]; if (!pick) return false;
        const sps = all(pkg.doc(pick), P + 'sp'), ti = sps.find(x => /^(?:title|ctrTitle)$/.test(holder(x))), bo = sps.find(x => holder(x) === 'body'), ph = x => xml(all(x, P + 'ph')[0]), one = (x, id, name, ls) => `<${P}sp><${P}nvSpPr><${P}cNvPr id="${id}" name="${name}"/><${P}cNvSpPr><${W}spLocks noGrp="1"/></${P}cNvSpPr><${P}nvPr>${ph(x)}</${P}nvPr></${P}nvSpPr><${P}spPr/><${P}txBody><${W}bodyPr/><${W}lstStyle/>${(ls.length ? ls : ['']).map(l => `<${W}p>${l ? `<${W}r><${W}rPr lang="en-US"/><${W}t>${enc(l)}</${W}t></${W}r>` : ''}</${W}p>`).join('')}</${P}txBody></${P}sp>`;
        const p = free(), ns = `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`, X = P === 'p:' && W === 'a:' ? ns : ns.replace('xmlns:p=', P ? `xmlns:${P.slice(0, -1)}=` : 'xmlns=').replace('xmlns:a=', W ? `xmlns:${W.slice(0, -1)}=` : 'xmlns=');
        pkg.set(p, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<${P}sld ${X}><${P}cSld><${P}spTree><${P}nvGrpSpPr><${P}cNvPr id="1" name=""/><${P}cNvGrpSpPr/><${P}nvPr/></${P}nvGrpSpPr><${P}grpSpPr/>${ti ? one(ti, 2, 'Title', [title]) : ''}${bo ? one(bo, 3, 'Content', lines) : ''}</${P}spTree></${P}cSld><${P}clrMapOvr><${W}masterClrMapping/></${P}clrMapOvr></${P}sld>`);
        addRel(pkg, p, 'slideLayout', '../slideLayouts/' + pick.split('/').pop()); typeOf(pkg, p, SLIDE); place(addRel(pkg, main, 'slide', p.replace(/^ppt\//, '')), at == null ? s.length : at); return true;
      },
    };
  }

  /* ---------- Excel ---------- */
  const colNo = s => [...s.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0), colName = n => { let s = ''; for (; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const refOf = r => { const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(String(r).trim()); return m ? { c: colNo(m[1]), r: +m[2] } : null; };
  /* the cell names inside a formula, but not the ones inside "text" or part of a function name */
  const REFS = /"(?:[^"]|"")*"|((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})(?![\w(.])|((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(?<![\w$.])(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![\w(.:])/g;
  const sheetIn = s => s ? s.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : null;
  /* copy a formula to another cell: A1 moves, $A$1 stays */
  const shift = (f, dr, dc) => f.replace(REFS, (m, sh, a, c, b, r) => { if (!r) return m; const C = a ? colNo(c) : colNo(c) + dc, R = b ? +r : +r + dr; return C < 1 || R < 1 ? '#REF!' : (sh || '') + a + colName(C) + b + R; });
  /* rows or columns were added (n > 0) or taken out (n < 0) at `at` of sheet `name`: follow the cells that moved */
  function moved(f, name, here, axis, at, n) {
    let last = null; // the sheet named before a range also counts for its second half
    return f.replace(REFS, (m, sh, a, c, b, r, sh2, a2, c2, b2, d2, off) => {
      if (r) { const colon = f[off - 1] === ':', on = sh ? sheetIn(sh) : colon ? last : here; last = on; if (on.toLowerCase() !== name.toLowerCase()) return m; const v = axis === 'r' ? +r : colNo(c); if (v < at) return m;
        if (n < 0 && v < at - n) { const range = colon || f[off + m.length] === ':'; if (!range) return '#REF!'; const e = colon ? at - 1 : at; return (sh || '') + (axis === 'r' ? a + c + b + Math.max(1, e) : a + colName(Math.max(1, e)) + b + r); }
        return (sh || '') + (axis === 'r' ? a + c + b + (v + n) : a + colName(v + n) + b + r); }
      if (c2 && axis === 'c') { const on = sh2 ? sheetIn(sh2) : here; if (on.toLowerCase() !== name.toLowerCase()) return m; const go = (v, end) => v < at ? v : n < 0 && v < at - n ? Math.max(1, end ? at - 1 : at) : v + n; return (sh2 || '') + a2 + colName(go(colNo(c2))) + ':' + b2 + colName(go(colNo(d2), 1)); }
      return m;
    });
  }
  const isNum = v => typeof v === 'number' ? Number.isFinite(v) : /^\s*-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?(?:e[+-]?\d+)?\s*$/i.test(v) && !/^\s*-?0\d/.test(v), asNum = v => typeof v === 'number' ? v : Number(String(v).replace(/,/g, ''));

  /* a small calculator for the usual formulas. Anything it does not know is left for Excel */
  function calc(f, cell, range, name) {
    const T = [...f.matchAll(/\s*(?:("(?:[^"]|"")*")|((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(\$?[A-Za-z]{1,3}\$?\d+)(?::(\$?[A-Za-z]{1,3}\$?\d+))?(?![\w(])|(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z][\w.]*)|(<>|<=|>=|[-+*\/^&=<>(),%]))|(\S)/gy)]; let i = 0;
    if (T.some(t => t[8]) || T.reduce((n, t) => n + t[0].length, 0) < f.trimEnd().length) throw 0;
    const peek = () => T[i]?.[7], eat = o => { if (peek() !== o) throw 0; i++; }, num = v => { if (Array.isArray(v)) throw 0; if (v === '' || v == null) return 0; if (typeof v === 'boolean') return +v; if (typeof v === 'number') return v; if (isNum(v)) return asNum(v); throw 0; };
    const F = {
      SUM: a => nums(a).reduce((x, y) => x + y, 0), AVERAGE: a => { const n = nums(a); if (!n.length) throw 0; return n.reduce((x, y) => x + y, 0) / n.length; }, MIN: a => nums(a).length ? Math.min(...nums(a)) : 0, MAX: a => nums(a).length ? Math.max(...nums(a)) : 0, COUNT: a => nums(a).length, COUNTA: a => flat(a).filter(v => v !== '' && v != null).length,
      PRODUCT: a => nums(a).reduce((x, y) => x * y, 1), ABS: a => Math.abs(num(a[0])), INT: a => Math.floor(num(a[0])), SQRT: a => { if (num(a[0]) < 0) throw 0; return Math.sqrt(num(a[0])); }, ROUND: a => { const p = 10 ** num(a[1] ?? 0), x = num(a[0]); return Math.sign(x) * Math.round(Math.abs(x) * p + 1e-9) / p; }, MOD: a => { const d = num(a[1]); if (!d) throw 0; return num(a[0]) - d * Math.floor(num(a[0]) / d); },
      AND: a => flat(a).every(v => !!v), OR: a => flat(a).some(v => !!v), NOT: a => !a[0], LEN: a => str(a[0]).length, UPPER: a => str(a[0]).toUpperCase(), LOWER: a => str(a[0]).toLowerCase(), TRIM: a => str(a[0]).trim().replace(/ +/g, ' '), CONCATENATE: a => a.map(str).join(''), CONCAT: a => flat(a).map(str).join(''),
      COUNTIF: a => flat([a[0]]).filter(test(a[1])).length, SUMIF: a => { const k = flat([a[0]]), v = flat([a[2] ?? a[0]]), t = test(a[1]); return k.reduce((s, x, j) => s + (t(x) && typeof v[j] === 'number' ? v[j] : 0), 0); }, AVERAGEIF: a => { const k = flat([a[0]]), v = flat([a[2] ?? a[0]]), t = test(a[1]), g = v.filter((x, j) => t(k[j]) && typeof x === 'number'); if (!g.length) throw 0; return g.reduce((x, y) => x + y, 0) / g.length; }, MEDIAN: a => { const n = nums(a).sort((x, y) => x - y); if (!n.length) throw 0; const h = n.length >> 1; return n.length % 2 ? n[h] : (n[h - 1] + n[h]) / 2; },
    };
    const flat = a => a.flatMap(v => Array.isArray(v) ? v : [v]), nums = a => a.flatMap(v => Array.isArray(v) ? v.filter(x => typeof x === 'number') : v === '' || v == null ? [] : [num(v)]), str = v => { if (Array.isArray(v)) throw 0; return v === true ? 'TRUE' : v === false ? 'FALSE' : v == null ? '' : String(v); };
    const cmp = (a, o, b) => { const x = a === '' || a == null ? (typeof b === 'number' ? 0 : '') : a, y = b === '' || b == null ? (typeof a === 'number' ? 0 : '') : b, s = typeof x === typeof y ? typeof x === 'string' ? x.toLowerCase().localeCompare(y.toLowerCase()) : x - y : typeof x === 'number' ? -1 : 1; return o === '=' ? !s : o === '<>' ? !!s : o === '<' ? s < 0 : o === '>' ? s > 0 : o === '<=' ? s <= 0 : s >= 0; };
    const test = c => { if (/[*?~]/.test(c)) throw 0; const m = /^(<>|<=|>=|=|<|>)?(.*)$/.exec(str(c)), v = isNum(m[2]) ? asNum(m[2]) : m[2]; return x => typeof v === 'number' && typeof x !== 'number' ? m[1] === '<>' : cmp(x, m[1] || '=', v); };
    const atom = () => { const t = T[i]; if (!t) throw 0;
      if (t[1]) { i++; return t[1].slice(1, -1).replace(/""/g, '"'); } if (t[3]) { i++; const on = t[2] ? sheetIn(t[2]) : name; return t[4] ? range(on, t[3], t[4]) : cell(on, t[3]); } if (t[5]) { i++; return Number(t[5]); }
      if (t[6]) { const n = t[6].toUpperCase(); i++; if (n === 'TRUE' || n === 'FALSE') return n === 'TRUE'; eat('('); if (n === 'IF' || n === 'IFERROR') { const s = i, args = []; let depth = 0, from = i; for (; i < T.length; i++) { const o = T[i][7]; if (o === '(') depth++; else if (o === ')' && depth-- === 0) break; else if (o === ',' && !depth) { args.push([from, i]); from = i + 1; } } args.push([from, i]); const end = i, run = a => { if (!a || a[0] === a[1]) return a ? 0 : false; i = a[0]; const v = comp(); if (i !== a[1]) throw 0; return v; }; let v; if (n === 'IF') v = run(args[0]) ? run(args[1]) : run(args[2]); else try { v = run(args[0]); } catch { v = run(args[1]); } i = end; eat(')'); return v; }
        const args = []; if (peek() !== ')') { args.push(comp()); while (peek() === ',') { i++; args.push(peek() === ',' || peek() === ')' ? '' : comp()); } } eat(')'); if (!F[n]) throw 0; return F[n](args); }
      if (peek() === '(') { i++; const v = comp(); eat(')'); return v; } throw 0; };
    const post = () => { let v = atom(); while (peek() === '%') { i++; v = num(v) / 100; } return v; }, sign = () => { if (peek() === '-') { i++; return -num(sign()); } if (peek() === '+') { i++; return num(sign()); } return post(); }, pow = () => { let v = sign(); while (peek() === '^') { i++; v = num(v) ** num(sign()); } return v; };
    const mul = () => { let v = pow(); for (let o; (o = peek()) === '*' || o === '/';) { i++; const w = num(pow()); if (o === '/' && !w) throw 0; v = o === '*' ? num(v) * w : num(v) / w; } return v; }, add = () => { let v = mul(); for (let o; (o = peek()) === '+' || o === '-';) { i++; const w = num(mul()); v = o === '+' ? num(v) + w : num(v) - w; } return v; }, cat = () => { let v = add(); while (peek() === '&') { i++; v = str(v) + str(add()); } return v; };
    const comp = () => { let v = cat(); for (let o; (o = peek()) && /^(?:<>|<=|>=|=|<|>)$/.test(o);) { i++; v = cmp(v, o, cat()); } return v; };
    const v = comp(); if (i !== T.length || Array.isArray(v) || (typeof v === 'number' && !Number.isFinite(v))) throw 0; return v;
  }

  function book(pkg) {
    const main = rels(pkg, '').find(r => r.type === 'officeDocument')?.target || 'xl/workbook.xml', d = pkg.doc(main); if (!d) throw Error('This Excel file has no workbook part.');
    const X = prefix(d, /spreadsheetml(?:\/2006)?\/main/), top = rootOf(d), R = rels(pkg, main), shared = R.find(r => r.type === 'sharedStrings')?.target;
    const strings = shared && pkg.doc(shared) ? kids(rootOf(pkg.doc(shared)), prefix(pkg.doc(shared), /spreadsheetml/) + 'si').map(s => all(s, prefix(pkg.doc(shared), /spreadsheetml/) + 't').filter(t => !/rPh$/.test(t.p.n)).map(text).join('')) : [];
    const sheets = kids(kid(top, X + 'sheets'), X + 'sheet').map(e => { const path = R.find(r => r.id === attr(e, 'r:id'))?.target; return { e, get name() { return attr(e, 'name'); }, path, hidden: /hidden/i.test(attr(e, 'state') || ''), doc: pkg.doc(path) }; }).filter(s => s.doc && rootOf(s.doc).n.endsWith('worksheet'));
    if (!sheets.length) throw Error('This Excel file has no sheet with cells.');
    const get = n => typeof n === 'number' ? sheets[n - 1] : !n ? sheets.find(s => !s.hidden) || sheets[0] : sheets.find(s => s.name.toLowerCase() === String(n).trim().toLowerCase()), data = s => kid(rootOf(s.doc), X + 'sheetData');
    const rowOf = (s, r, add) => { const D = data(s), rows = kids(D, X + 'row'); let e = rows.find(x => +attr(x, 'r') === r); if (!e && add) { e = make(`<${X}row r="${r}"></${X}row>`); const n = rows.find(x => +attr(x, 'r') > r); put(D, n ? D.c.indexOf(n) : D.c.length, e); D.s = 0; } return e; };
    const cellOf = (s, c, r, add) => { const row = rowOf(s, r, add); if (!row) return null; const list = kids(row, X + 'c'); let e = list.find(x => attr(x, 'r') === colName(c) + r); if (!e && add) { e = make(`<${X}c r="${colName(c) + r}"></${X}c>`); const n = list.find(x => refOf(attr(x, 'r')).c > c); put(row, n ? row.c.indexOf(n) : row.c.length, e); row.s = 0; setAttr(row, 'spans', null); } return e; };
    /* older files leave out the names of rows and cells: write them in, so that everything can be found */
    for (const s of sheets) { let r = 0; for (const row of kids(data(s), X + 'row')) { r = +attr(row, 'r') || r + 1; if (!attr(row, 'r')) setAttr(row, 'r', r); let c = 0; for (const e of kids(row, X + 'c')) { const at = refOf(attr(e, 'r') || ''); c = at ? at.c : c + 1; if (!at) setAttr(e, 'r', colName(c) + r); } } }
    const formula = (s, e) => { const f = kid(e, X + 'f'); if (!f) return null; const own = text(f); if (own) return own; if (attr(f, 't') !== 'shared') return null; const si = attr(f, 'si'), head = all(data(s), X + 'f').find(x => attr(x, 'si') === si && text(x)); if (!head) return null; const a = refOf(attr(head.p, 'r')), b = refOf(attr(e, 'r')); return shift(text(head), b.r - a.r, b.c - a.c); };
    const value = e => { if (!e) return ''; const t = attr(e, 't'), v = kid(e, X + 'v'); if (t === 'inlineStr') return all(e, X + 't').map(text).join(''); if (!v) return ''; const s = text(v); return t === 's' ? strings[+s] ?? '' : t === 'str' ? s : t === 'b' ? s === '1' : t === 'e' ? s : s === '' ? '' : Number(s); };
    const size = s => { let r = 0, c = 0; for (const row of kids(data(s), X + 'row')) for (const e of kids(row, X + 'c')) if (value(e) !== '' || kid(e, X + 'f')) { const a = refOf(attr(e, 'r')); r = Math.max(r, a.r); c = Math.max(c, a.c); } return { r, c }; };
    /* shared formulas are written out in full before cells move */
    const own = s => { const list = all(data(s), X + 'f').filter(f => attr(f, 't') === 'shared').map(f => [f, formula(s, f.p)]); for (const [f, t] of list) if (t != null) { setText(f, t); f.s = 0; for (const k of ['t', 'si', 'ref']) setAttr(f, k, null); } };
    let touched = false, still = false; const before = new Map();
    /* what the calculator makes of each formula before anything changes. Where it agrees with Excel, it may write the new result */
    const run = memo => { const busy = new Set(); const cell = (n, ref) => { const s = get(n), a = refOf(ref); if (!s || !a) throw 0; const key = s.name + '!' + colName(a.c) + a.r; if (memo.has(key)) { const v = memo.get(key); if (v === memo) throw 0; return v; } const e = cellOf(s, a.c, a.r), f = e && formula(s, e); if (f == null) { const v = value(e); if (typeof v === 'string' && /^#/.test(v) && attr(e, 't') === 'e') throw 0; return v; } if (busy.has(key)) throw 0; busy.add(key); let v; try { v = calc(f, cell, range, s.name); memo.set(key, v); } catch { memo.set(key, memo); throw 0; } finally { busy.delete(key); } return v; };
      const range = (n, a, b) => { const p = refOf(a), q = refOf(b), out = []; if ((q.r - p.r + 1) * (q.c - p.c + 1) > 200000) throw 0; for (let r = p.r; r <= q.r; r++) for (let c = p.c; c <= q.c; c++) out.push(cell(n, colName(c) + r)); return out; }; return cell; };
    const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) : a === b;
    const learn = () => { if (before.size || touched) return; const c = run(new Map()); for (const s of sheets) for (const f of all(data(s), X + 'f')) { const e = f.p; const v0 = kid(e, X + 'v'); let ok = !v0 || text(v0) === ''; if (!ok) try { ok = same(c(s.name, attr(e, 'r')), value(e)); } catch {} before.set(e, ok); } };
    const live = (s, c, r) => { const e = cellOf(s, c, r); if (e && kid(e, X + 'f') && (touched || !kid(e, X + 'v') || text(kid(e, X + 'v')) === '')) try { return run(new Map())(s.name, colName(c) + r); } catch { return ''; } return value(e); };
    const write = (e, v) => { const f = kid(e, X + 'f'); e.c = f ? [f] : []; e.s = 0; setAttr(e, 't', null); if (v === '' || v == null) return; if (typeof v === 'number') put(e, e.c.length, make(`<${X}v>${v}</${X}v>`)); else if (typeof v === 'boolean') { setAttr(e, 't', 'b'); put(e, e.c.length, make(`<${X}v>${+v}</${X}v>`)); } else if (f) { setAttr(e, 't', 'str'); put(e, e.c.length, make(`<${X}v>${enc(v)}</${X}v>`)); } else { setAttr(e, 't', 'inlineStr'); put(e, e.c.length, make(`<${X}is><${X}t xml:space="preserve">${enc(v)}</${X}t></${X}is>`)); } };
    function finish() { // new results where the calculator is sure; the rest is left empty for Excel to fill in when it opens the file
      if (!touched) return { stale: 0 }; const c = run(new Map()); let stale = 0;
      for (const s of sheets) { for (const f of all(data(s), X + 'f')) { const e = f.p, was = before.get(e), arr = attr(f, 't') === 'array' || attr(f, 't') === 'dataTable'; let v, ok = was !== false && !arr; if (ok) try { v = c(s.name, attr(e, 'r')); } catch { ok = false; } if (ok) { if (!same(v, value(e))) write(e, v); } else { const old = kid(e, X + 'v'); if (old) { cut(old); setAttr(e, 't', null); } stale++; } }
        const z = size(s), dim = kid(rootOf(s.doc), X + 'dimension'); if (dim) setAttr(dim, 'ref', z.r ? 'A1:' + colName(z.c) + z.r : 'A1'); }
      let cp = kid(top, X + 'calcPr'); if (!cp) { cp = make(`<${X}calcPr/>`); const late = ['oleSize', 'customWorkbookViews', 'pivotCaches', 'smartTagPr', 'smartTagTypes', 'webPublishing', 'fileRecoveryPr', 'webPublishObjects', 'extLst'].map(n => kid(top, X + n)).find(Boolean); put(top, late ? top.c.indexOf(late) : top.c.length, cp); } setAttr(cp, 'fullCalcOnLoad', '1');
      const chain = R.find(r => r.type === 'calcChain'); if (chain && pkg.has(chain.target)) { pkg.drop(chain.target); typeOf(pkg, chain.target, null); cut(chain.e); } return { stale };
    }
    /* move every name of a cell in the whole file */
    function follow(s, axis, at, n) {
      learn(); touched = true; sheets.forEach(own); const name = s.name, mv = (f, here) => moved(f, name, here, axis, at, n), area = ref => ref.split(' ').map(x => mv(x, name)).filter(x => !x.includes('#REF!')).join(' ');
      for (const row of [...kids(data(s), X + 'row')]) { const r = +attr(row, 'r'); if (axis === 'r') { if (r < at) continue; if (n < 0 && r < at - n) { cut(row); continue; } setAttr(row, 'r', r + n); for (const e of kids(row, X + 'c')) setAttr(e, 'r', colName(refOf(attr(e, 'r')).c) + (r + n)); } else { setAttr(row, 'spans', null); for (const e of [...kids(row, X + 'c')]) { const c = refOf(attr(e, 'r')).c; if (c < at) continue; if (n < 0 && c < at - n) cut(e); else setAttr(e, 'r', colName(c + n) + r); } } }
      if (axis === 'c') { const cols = kid(rootOf(s.doc), X + 'cols'); for (const c of kids(cols, X + 'col')) { let a = +attr(c, 'min'), b = +attr(c, 'max'); if (n > 0) { if (a >= at) a += n; if (b >= at) b += n; } else { const g = v => v < at ? v : v < at - n ? null : v + n; const a2 = g(a) ?? at, b2 = g(b) ?? at - 1; a = a2; b = b2; } if (b < a) cut(c); else { setAttr(c, 'min', a); setAttr(c, 'max', b); } } if (cols && !kids(cols, X + 'col').length) cut(cols); }
      for (const o of sheets) for (const f of all(data(o), X + 'f')) { const t = text(f), u = mv(t, o.name); if (u !== t) setText(f, u); if (o === s && attr(f, 'ref')) setAttr(f, 'ref', area(attr(f, 'ref')) || attr(f, 'ref')); }
      const outer = rootOf(s.doc); for (const e of outer.c) { if (!e.n || e.n === X + 'sheetData') continue; const go = q => { for (const k of ['ref', 'sqref', 'activeCell', 'topLeftCell']) { const v = attr(q, k); if (v == null) continue; const u = area(v); if (u) setAttr(q, k, u); else if (k === 'ref' || k === 'sqref') q.dead = 1; } for (const c of [...q.c]) if (c.n) go(c); if (/(?:formula1|formula2|formula|:f|:sqref)$/.test(q.n) && q.c.length) setText(q, mv(text(q), name)); }; go(e); const sweep = q => { for (const c of [...q.c]) if (c.n) { sweep(c); if (c.dead) cut(c); } if (attr(q, 'count') && /(?:mergeCells|dataValidations|tableParts)$/.test(q.n)) setAttr(q, 'count', q.c.filter(x => x.n).length); }; sweep(e); }
      for (const n0 of ['mergeCells', 'dataValidations', 'hyperlinks']) { const e = kid(outer, X + n0); if (e && !e.c.some(x => x.n)) cut(e); }
      for (const f of all(kid(top, X + 'definedNames') || { c: [] }, X + 'definedName')) { const t = text(f), u = mv(t, ''); if (u !== t) setText(f, u); }
      for (const r of rels(pkg, s.path)) { const q = pkg.doc(r.target); if (!q) continue; if (r.type === 'table') { const t = rootOf(q), P = prefix(q, /spreadsheetml/); for (const e of [t, kid(t, P + 'autoFilter')].filter(Boolean)) { const u = area(attr(e, 'ref') || ''); if (u) setAttr(e, 'ref', u); } if (axis === 'c') tableCols(s, q); }
        if (r.type === 'drawing') for (const e of all(q, 'xdr:' + (axis === 'r' ? 'row' : 'col'))) { const v = +text(e) + 1; if (v >= at) setText(e, String(Math.max(0, (n < 0 && v < at - n ? at : v + n) - 1))); } }
      for (const p of pkg.names()) if (/^xl\/charts\/chart[^/]*\.xml$/.test(p)) for (const f of all(pkg.doc(p), 'c:f')) { const t = text(f), u = mv(t, ''); if (u !== t) setText(f, u); }
    }
    /* an Excel "table" keeps a list of its headings, which must match the cells */
    function tableCols(s, q) { const t = rootOf(q), P = prefix(q, /spreadsheetml/), [a, b] = attr(t, 'ref').split(':').map(refOf), list = kid(t, P + 'tableColumns'), old = kids(list, P + 'tableColumn'), byName = new Map(old.map(e => [attr(e, 'name'), e])), used = new Set(), out = []; let id = Math.max(0, ...old.map(e => +attr(e, 'id')));
      for (let c = a.c; c <= b.c; c++) { let n = String(value(cellOf(s, c, a.r)) || 'Column' + (c - a.c + 1)); while (used.has(n.toLowerCase())) n += '2'; used.add(n.toLowerCase()); const e = byName.get(n) ? clone(byName.get(n)) : make(`<${P}tableColumn id="${++id}" name="${encA(n)}"/>`); out.push(e); if (String(value(cellOf(s, c, a.r))) !== n) write(cellOf(s, c, a.r, true), n); }
      list.c = []; put(list, 0, ...out); setAttr(list, 'count', out.length); }
    const tablesOn = s => rels(pkg, s.path).filter(r => r.type === 'table' && pkg.doc(r.target)).map(r => pkg.doc(r.target));
    const grow = (s, r, c) => { if (still) return; for (const q of tablesOn(s)) { const t = rootOf(q), P = prefix(q, /spreadsheetml/), [a, b] = attr(t, 'ref').split(':').map(refOf); if (+attr(t, 'totalsRowCount')) continue; let hit = false; if (r === b.r + 1 && c >= a.c && c <= b.c) { b.r = r; hit = true; } const wider = c === b.c + 1 && r === a.r; if (wider) { b.c = c; hit = true; } if (!hit) continue; const ref = colName(a.c) + a.r + ':' + colName(b.c) + b.r; setAttr(t, 'ref', ref); const f = kid(t, P + 'autoFilter'); if (f) setAttr(f, 'ref', ref); if (wider) tableCols(s, q); } };
    function setCell(s, c, r, v, like) {
      learn(); touched = true; const e = cellOf(s, c, r, true), f = kid(e, X + 'f');
      if (f && attr(f, 't') === 'shared' && text(f)) own(s); const g = kid(e, X + 'f'); if (g) cut(g); if (like && attr(e, 's') == null) setAttr(e, 's', attr(like, 's')); if (like && attr(like, 's') == null && attr(e, 's') == null) setAttr(e, 's', null);
      if (typeof v === 'string' && /^=./.test(v)) { write(e, ''); put(e, 0, make(`<${X}f>${enc(v.slice(1))}</${X}f>`)); before.delete(e); } else write(e, typeof v === 'string' ? isNum(v) ? asNum(v) : /^(?:true|false)$/i.test(v) ? /^t/i.test(v) : v : v); grow(s, r, c);
    }
    /* where the table on a sheet starts: the first row that has the most filled cells near the top */
    const head = s => { const z = size(s); let best = 1, most = 0; for (let r = 1; r <= Math.min(z.r, 15); r++) { let n = 0, words = 0; for (let c = 1; c <= z.c; c++) { const v = value(cellOf(s, c, r)); if (v !== '') { n++; if (typeof v === 'string') words++; } } if (n > most && words >= n / 2) { most = n; best = r; } } return best; };
    const TOTAL = /^\s*(?:grand |sub-?)?totals?\b|^\s*(?:average|sum|overall)\b/i, lastRow = s => { const z = size(s); for (let c = 1; c <= z.c; c++) if (TOTAL.test(String(value(cellOf(s, c, z.r)))) && z.r > head(s) + 1) return z.r - 1; return z.r; }; // not the total row
    const column = (s, n) => { const z = size(s), h = head(s), t = String(n).trim().toLowerCase().replace(/^column\s+/, ''); for (let c = 1; c <= z.c; c++) if (String(value(cellOf(s, c, h))).trim().toLowerCase() === t) return c; const m = /^\$?([a-z]{1,3})$/.exec(t); if (m && colNo(m[1]) <= z.c + 1) return colNo(m[1]); for (let c = 1; c <= z.c; c++) if (t.length > 2 && String(value(cellOf(s, c, h))).trim().toLowerCase().includes(t)) return c; return 0; };
    let looks = null;
    function look(e, f) { // a new cell style: the cell's own one plus bold, colour or fill
      const path = R.find(r => r.type === 'styles')?.target, q = pkg.doc(path); if (!q) return false; const t = rootOf(q), S = prefix(q, /spreadsheetml/), xfs = kid(t, S + 'cellXfs'), id = +(attr(e, 's') || 0), key = id + JSON.stringify(f); looks ||= new Map(); if (looks.has(key)) { setAttr(e, 's', looks.get(key)); return true; }
      const add = (box, n) => { put(box, box.c.length, n); const k = box.c.filter(x => x.n).length; setAttr(box, 'count', k); return k - 1; }, base = kids(xfs, S + 'xf')[id] || kids(xfs, S + 'xf')[0], xf = clone(base); xf.s = 0;
      if (f.bold != null || f.italic != null || f.color || f.size || f.underline != null) { const box = kid(t, S + 'fonts'), font = clone(kids(box, S + 'font')[+(attr(base, 'fontId') || 0)]); font.s = 0; const flag = (n, on, at, a = '') => { const o = kid(font, S + n); if (o) cut(o); if (on) put(font, at, make(`<${S}${n}${a}/>`)); }; if (f.underline != null) flag('u', f.underline, 0); if (f.italic != null) flag('i', f.italic, 0); if (f.bold != null) flag('b', f.bold, 0); const place = n => { const i = font.c.findIndex(x => /(?:name|family|charset|scheme)$/.test(x.n || '')); return i < 0 ? font.c.length : i; }; if (f.size) flag('sz', 1, Math.max(0, font.c.findIndex(x => /(?:sz|color|name)$/.test(x.n || ''))), ` val="${f.size}"`); if (f.color) flag('color', 1, place(), ` rgb="FF${f.color}"`); setAttr(xf, 'fontId', add(box, font)); setAttr(xf, 'applyFont', '1'); }
      if (f.fill) { setAttr(xf, 'fillId', add(kid(t, S + 'fills'), make(`<${S}fill><${S}patternFill patternType="solid"><${S}fgColor rgb="FF${f.fill}"/><${S}bgColor indexed="64"/></${S}patternFill></${S}fill>`))); setAttr(xf, 'applyFill', '1'); }
      if (f.number) { const built = { '0': 1, '0.00': 2, '#,##0': 3, '#,##0.00': 4, '0%': 9, '0.00%': 10 }[f.number]; let n = built; if (n == null) { let box = kid(t, S + 'numFmts'); if (!box) { box = make(`<${S}numFmts count="0"></${S}numFmts>`); put(t, 0, box); } n = Math.max(163, ...kids(box, S + 'numFmt').map(x => +attr(x, 'numFmtId'))) + 1; add(box, make(`<${S}numFmt numFmtId="${n}" formatCode="${encA(f.number)}"/>`)); } setAttr(xf, 'numFmtId', n); setAttr(xf, 'applyNumberFormat', '1'); }
      if (f.align) { const o = kid(xf, S + 'alignment'); if (o) setAttr(o, 'horizontal', f.align); else put(xf, 0, make(`<${S}alignment horizontal="${f.align}"/>`)); setAttr(xf, 'applyAlignment', '1'); }
      const at = add(xfs, xf); looks.set(key, at); setAttr(e, 's', at); return true;
    }
    const each = (s, ref) => { const m = /^\s*([A-Za-z]{1,3}\d+)(?::([A-Za-z]{1,3}\d+))?\s*$/.exec(ref || ''); if (!m) return []; const a = refOf(m[1]), b = refOf(m[2] || m[1]), out = []; for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r); r++) for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c); c++) out.push([c, r]); return out.length > 20000 ? [] : out; };
    return {
      kind: 'xlsx', names: () => sheets.map(s => s.name), sheet: get, size: n => size(get(n)), head: n => head(get(n)), last: n => lastRow(get(n)), column: (n, c) => column(get(n), c), finish,
      value: (n, ref) => { const a = refOf(ref); return a ? value(cellOf(get(n), a.c, a.r)) : ''; }, formula: (n, ref) => { const a = refOf(ref), s = get(n), e = a && cellOf(s, a.c, a.r); return e ? formula(s, e) : null; },
      rows: (n, max = 500) => { const s = get(n), z = size(s), out = []; for (let r = 1; r <= Math.min(z.r, max); r++) { const row = []; for (let c = 1; c <= z.c; c++) { const e = cellOf(s, c, r), f = e && formula(s, e); row.push({ v: f ? live(s, c, r) : value(e), f }); } out.push(row); } return out; },
      set: (n, ref, v) => { const s = get(n), a = refOf(ref); if (!s || !a || a.r > 1048576 || a.c > 16384) return false; setCell(s, a.c, a.r, v); return true; },
      swap: (find, to, o = {}) => { const re = findRe(find, o.exact), whole = isNum(find); let n = 0; for (const s of o.sheet ? [get(o.sheet)].filter(Boolean) : sheets) for (const row of kids(data(s), X + 'row')) for (const e of kids(row, X + 'c')) { if (o.once && n) return n; if (kid(e, X + 'f')) continue; const v = value(e); if (v === '' || typeof v === 'boolean') continue; if (typeof v === 'number') { if (whole && v === asNum(find)) { const a = refOf(attr(e, 'r')); setCell(s, a.c, a.r, to); n++; } continue; } re.lastIndex = 0; let k = 0; const u = v.replace(re, () => (k++, to)); if (k && u !== v) { const a = refOf(attr(e, 'r')); setCell(s, a.c, a.r, isNum(u) && !isNum(v) && u !== to ? u : u); n += k; } } return n; },
      addRow: (n, cells, at) => { // at the end of the list (above a total row), or after row `at`
        const s = get(n); if (!s) return 0; const h = head(s), end = lastRow(s), z = size(s), r = (at ?? end) + 1, src = Math.max(h + 1, Math.min(r - 1, end)); if (r <= z.r) follow(s, 'r', r, 1);
        const list = Array.isArray(cells) ? cells.map((v, i) => [i + 1, v]) : Object.entries(cells).map(([k, v]) => [column(s, k), v]).filter(x => x[0]), given = new Map(list), wide = Math.max(z.c, ...given.keys());
        for (let c = 1; c <= wide; c++) { const like = src > h ? cellOf(s, c, src) : null, f = like && formula(s, like), v = given.get(c); if ((v == null || v === '') && f) setCell(s, c, r, '=' + shift(f, r - src, 0), like); else if (v != null && v !== '') setCell(s, c, r, v, like); else if (like && attr(like, 's') != null) { const e = cellOf(s, c, r, true); if (attr(e, 's') == null) setAttr(e, 's', attr(like, 's')); grow(s, r, c); } }
        if (r === end + 1) stretch(s, h, end, r); return r; },
      dropRow: (n, r) => { const s = get(n); if (!s || r < 1 || r > size(s).r) return false; follow(s, 'r', r, -1); return true; },
      dropColumn: (n, c) => { const s = get(n), k = typeof c === 'number' ? c : column(s, c); if (!s || !k || k > size(s).c) return false; follow(s, 'c', k, -1); return true; },
      addColumn: (n, title, fill, at) => { // fill: a formula for the first data row, or a list of values
        const s = get(n); if (!s) return 0; const h = head(s), end = lastRow(s), z = size(s), c = at ? column(s, at) + 1 : z.c + 1; if (c <= z.c) follow(s, 'c', c, 1); const near = Math.max(1, c - 1); setCell(s, c, h, title, cellOf(s, near, h));
        for (let r = h + 1; r <= end; r++) { const v = typeof fill === 'string' && /^=/.test(fill) ? '=' + shift(fill.slice(1), r - h - 1, 0) : Array.isArray(fill) ? fill[r - h - 1] : fill; if (v != null && v !== '') setCell(s, c, r, v, cellOf(s, near, r)); } return c; },
      total: (n, cols, fn = 'SUM', label = 'Total') => { const s = get(n); if (!s) return 0; const h = head(s), end = lastRow(s), z = size(s), r = end + 1, src = r - 1; if (end < z.r) return 0; const want = (cols?.length ? cols.map(c => column(s, c)).filter(Boolean) : Array.from({ length: z.c }, (_, i) => i + 1).filter(c => { let k = 0; for (let y = h + 1; y <= end; y++) { const v = value(cellOf(s, c, y)); if (typeof v === 'number') k++; else if (v !== '') return false; } return k; })); if (!want.length) return 0; still = true;
        if (!want.includes(1)) { setCell(s, 1, r, label, cellOf(s, 1, src)); look(cellOf(s, 1, r), { bold: true }); } for (const c of want) { setCell(s, c, r, `=${fn}(${colName(c)}${h + 1}:${colName(c)}${end})`, cellOf(s, c, src)); look(cellOf(s, c, r), { bold: true }); } still = false; return r; },
      sort: (n, c, down) => { const s = get(n); if (!s) return 'sheet'; const k = column(s, c), h = head(s), end = lastRow(s), z = size(s); if (!k) return 'column'; if (kid(rootOf(s.doc), X + 'mergeCells') && all(kid(rootOf(s.doc), X + 'mergeCells'), X + 'mergeCell').some(m => { const [a, b] = attr(m, 'ref').split(':').map(refOf); return (b || a).r > h && a.r <= end; })) return 'merged'; own(s);
        const rows = []; for (let r = h + 1; r <= end; r++) rows.push({ r, e: rowOf(s, r), key: live(s, k, r) }); for (const x of rows) for (const e of kids(x.e, X + 'c')) { const f = formula(s, e); if (f) { let bad = false; f.replace(REFS, (m, sh, a, cc, b, rr) => { if (rr && !sh && !b && +rr !== x.r) bad = true; return m; }); if (bad) return 'formula'; } }
        learn(); touched = true; const rank = v => v === '' || v == null ? 2 : typeof v === 'number' ? 0 : 1; const list = [...rows].sort((a, b) => rank(a.key) === 2 || rank(b.key) === 2 ? rank(a.key) - rank(b.key) : (down ? -1 : 1) * (rank(a.key) - rank(b.key) || (typeof a.key === 'number' ? a.key - b.key : String(a.key).localeCompare(String(b.key), undefined, { numeric: true, sensitivity: 'base' }))) || a.r - b.r);
        const taken = rows.map(x => x.r); for (const x of rows) if (x.e) cut(x.e); list.forEach((x, i) => { if (!x.e) return; const r = taken[i], D = data(s); for (const e of kids(x.e, X + 'c')) { const f = kid(e, X + 'f'); if (f && text(f)) setText(f, shift(text(f), r - x.r, 0)); setAttr(e, 'r', colName(refOf(attr(e, 'r')).c) + r); } setAttr(x.e, 'r', r); const nx = kids(D, X + 'row').find(y => +attr(y, 'r') > r); put(D, nx ? D.c.indexOf(nx) : D.c.length, x.e); }); return true; },
      rename: (n, to) => { const s = get(n); to = String(to).replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 31); if (!s || !to || sheets.some(x => x !== s && x.name.toLowerCase() === to.toLowerCase())) return false; const was = s.name, q = "'" + to.replace(/'/g, "''") + "'!", fix = t => t.replace(/"(?:[^"]|"")*"|('(?:[^']|'')+'|[A-Za-z_][\w.]*)!/g, (m, x) => x && sheetIn(x + '!').toLowerCase() === was.toLowerCase() ? q : m);
        learn(); touched = true; const docs = [...sheets.flatMap(x => all(data(x), X + 'f')), ...all(kid(top, X + 'definedNames') || { c: [] }, X + 'definedName'), ...pkg.names().filter(p => /^xl\/charts\/chart[^/]*\.xml$/.test(p)).flatMap(p => all(pkg.doc(p), 'c:f'))]; for (const f of docs) { const t = text(f), u = fix(t); if (u !== t) setText(f, u); } setAttr(s.e, 'name', to); return true; },
      format: (n, ref, o, where) => { const s = get(n), f = {}; if (!s) return 0; for (const k of ['bold', 'italic', 'underline']) if (typeof o[k] === 'boolean') f[k] = o[k]; if (colour(o.color)) f.color = colour(o.color); if (o.fill && colour(o.fill)) f.fill = { C00000: 'F8CBAD', '2E7D32': 'C6EFCE', '1F5FBF': 'BDD7EE', FFEB3B: 'FFF59D', E67300: 'FFE0B2', '7030A0': 'E1D5F0' }[colour(o.fill)] || colour(o.fill); if (o.size >= 4 && o.size <= 100) f.size = +o.size; if (/^(?:left|center|right)$/.test(o.align)) f.align = o.align; if (/^[#0,.%$€£"\s\-dmyh:sS]{1,24}$/.test(o.number || '')) f.number = o.number; if (!Object.keys(f).length) return 0; learn();
        const h = head(s), end = lastRow(s), z = size(s); let list = []; if (ref === 'header') for (let c = 1; c <= z.c; c++) list.push([c, h]); else if (where) { const k = column(s, where.column); if (!k) return 0; const v = isNum(where.value) ? asNum(where.value) : String(where.value).toLowerCase(), T = { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '=': (a, b) => a === b, '!=': (a, b) => a !== b, contains: (a, b) => String(a).includes(b) }[where.test]; if (!T) return 0; for (let r = h + 1; r <= end; r++) { let x = live(s, k, r); if (x === '') continue; if (typeof x === 'string') x = x.toLowerCase(); if (where.test !== 'contains' && typeof x !== typeof v) continue; if (T(x, v)) { if (where.whole) for (let c = 1; c <= z.c; c++) list.push([c, r]); else list.push([k, r]); } } }
        else if (/^\d+$/.test(ref)) for (let c = 1; c <= z.c; c++) list.push([c, +ref]); else { list = each(s, ref); if (!list.length) { const k = column(s, ref); if (k) for (let r = h + 1; r <= end; r++) list.push([k, r]); } } for (const [c, r] of list) look(cellOf(s, c, r, true), f); return list.length; },
    };
    /* totals, charts and names that covered the whole list also cover a row added at its end */
    function stretch(s, h, end, to) {
      const fix = (t, here) => t.replace(/((?:'(?:[^']|'')+'|[A-Za-z_][\w.]*)!)?(\$?[A-Za-z]{1,3}\$?)(\d+):(\$?[A-Za-z]{1,3}\$?)(\d+)/g, (m, sh, a, x, b, y) => (sh ? sheetIn(sh) : here).toLowerCase() === s.name.toLowerCase() && +y === end && (+x === h + 1 || +x === h) && end > +x ? `${sh || ''}${a}${x}:${b}${to}` : m), go = (f, here) => { const t = text(f), u = fix(t, here); if (u !== t) setText(f, u); };
      for (const o of sheets) for (const f of all(data(o), X + 'f')) if (!(o === s && refOf(attr(f.p, 'r')).r === to)) go(f, o.name);
      for (const f of all(kid(top, X + 'definedNames') || { c: [] }, X + 'definedName')) go(f, ''); for (const p of pkg.names()) if (/^xl\/charts\/chart[^/]*\.xml$/.test(p)) for (const f of all(pkg.doc(p), 'c:f')) go(f, '');
    }
  }

  /* did only the right things change? Compares the new package with the old one */
  function check(old, now) {
    const kept = old.names().filter(p => !now.names().includes(p)), extra = now.names().filter(p => !old.names().includes(p)), diff = now.names().filter(p => old.names().includes(p) && /\.(?:xml|rels)$/i.test(p) && old.raw(p) !== now.raw(p));
    for (const p of now.names()) if (/\.(?:xml|rels)$/i.test(p)) parse(now.raw(p));
    for (const p of now.names()) if (/\.rels$/.test(p)) { const owner = p.replace('_rels/', '').replace(/\.rels$/, ''); for (const r of rels(now, owner)) if (!r.out && !now.has(r.target) && old.has(r.target)) throw Error('A part went missing: ' + r.target); }
    for (const p of now.names()) if (/^xl\/tables\/[^/]+\.xml$/.test(p)) { const t = rootOf(now.doc(p) || { c: [] }), P = t ? prefix(now.doc(p), /spreadsheetml/) : '', [a, b] = (attr(t, 'ref') || '').split(':').map(refOf); if (b && kids(kid(t, P + 'tableColumns'), P + 'tableColumn').length !== b.c - a.c + 1) throw Error('A table did not come out right, so I stopped.'); }
    return { gone: kept, extra, diff };
  }
  const api = { parse, xml, open, pack, hunks, words, word, deck, book, calc, moved, shift, check, enc, dec, attr, all, kid, kids, text, colour, colName, colNo, refOf, isNum, asNum, rels, findRe };
  root.reviOffice = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
