/* PowerPoint files drawn as slides, and text editing for PowerPoint and Word files.
   slidesHTML(zip)            -> { html, urls, count }
   startEdit(root, kind, zip) -> lets you type in the drawn page
   saveEdit(root, kind, zip)  -> a new file with only the changed words replaced
   All text from the file is escaped. Sizes use cqw, so a slide fits any width without extra code. */
(root => {
  const E = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }, esc = t => String(t ?? '').replace(/[&<>"']/g, c => E[c]);
  const kids = (n, name) => n ? [...n.children].filter(c => c.localName === name) : [], kid = (n, name) => { if (n) for (const c of n.children) if (c.localName === name) return c; return null; };
  const at = (n, ...path) => { for (const p of path) n = kid(n, p); return n; };
  const all = (n, name) => n ? [...n.getElementsByTagName('*')].filter(x => x.localName === name) : [];
  const attr = (n, a) => { if (!n) return null; for (const x of n.attributes) if (x.localName === a) return x.value; return null; };
  const num = (v, d = 0) => { const n = Number(v); return v == null || v === '' || !Number.isFinite(n) ? d : n; };
  const yes = v => v === '1' || v === 'true' || v === 'on';
  const EMU = 12700, r2 = n => Math.round(n * 100) / 100;
  const parse = t => new DOMParser().parseFromString(t, 'application/xml');
  const join = (from, to) => { if (to[0] === '/') return to.slice(1); const out = from.split('/').slice(0, -1); for (const p of to.split('/')) p === '..' ? out.pop() : p !== '.' && out.push(p); return out.join('/'); };

  /* ---------- colours ---------- */
  const NAMED = { black: '000000', white: 'FFFFFF', red: 'FF0000', green: '008000', blue: '0000FF', yellow: 'FFFF00', gray: '808080', grey: '808080', orange: 'FFA500', ltGray: 'D3D3D3', dkGray: 'A9A9A9', navy: '000080', teal: '008080', purple: '800080' };
  const toRgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l]; };
  const toRgbH = ([h, s, l]) => { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; }; return [f(0), f(8), f(4)]; };
  const lin = x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }, gam = x => 255 * (x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  function colour(n, ctx) { // n holds one colour element, for example solidFill
    const c = n && [...n.children].find(x => /Clr$/.test(x.localName)); if (!c) return '';
    let h = c.localName === 'srgbClr' ? attr(c, 'val') : c.localName === 'sysClr' ? attr(c, 'lastClr') || (attr(c, 'val') === 'window' ? 'FFFFFF' : '000000') : c.localName === 'prstClr' ? NAMED[attr(c, 'val')] || '808080' : '';
    if (c.localName === 'schemeClr') { const v = attr(c, 'val'); if (v === 'phClr') h = ctx.ph || '000000'; else h = ctx.theme[ctx.map[v] || v] || '000000'; }
    if (!/^[0-9a-f]{6}/i.test(h || '')) return '';
    let rgb = toRgb(h), a = h.length > 6 ? Number(h.slice(7)) : 1;
    for (const m of c.children) { const v = num(attr(m, 'val')) / 100000; let s; switch (m.localName) {
      case 'alpha': a = clamp(v); break;
      case 'lumMod': s = toHsl(rgb); s[2] = clamp(s[2] * v); rgb = toRgbH(s); break;
      case 'lumOff': s = toHsl(rgb); s[2] = clamp(s[2] + v); rgb = toRgbH(s); break;
      case 'satMod': s = toHsl(rgb); s[1] = clamp(s[1] * v); rgb = toRgbH(s); break;
      case 'shade': rgb = rgb.map(x => gam(lin(x) * v)); break;
      case 'tint': rgb = rgb.map(x => gam(1 - (1 - lin(x)) * v)); break; } }
    const hex = rgb.map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
    return a < 1 ? '#' + hex + Math.round(a * 255).toString(16).padStart(2, '0') : '#' + hex;
  }
  const bare = c => (c || '').slice(1, 7).toUpperCase(), FILL = /^(solidFill|gradFill|blipFill|noFill|pattFill|grpFill)$/;
  const fillOf = n => n && [...n.children].find(x => FILL.test(x.localName));
  const stops = (g, ctx) => kids(kid(g, 'gsLst'), 'gs').map(s => [clamp(num(attr(s, 'pos')) / 100000), colour(s, ctx) || '#888888']).sort((a, b) => a[0] - b[0]);
  function cssFill(f, ctx) {
    if (!f) return '';
    if (f.localName === 'solidFill') return colour(f, ctx);
    if (f.localName === 'pattFill') return colour(kid(f, 'bgClr'), ctx) || colour(kid(f, 'fgClr'), ctx);
    if (f.localName === 'gradFill') { const s = stops(f, ctx).map(([p, c]) => `${c} ${r2(p * 100)}%`).join(','); return !s ? '' : kid(f, 'path') ? `radial-gradient(circle,${s})` : `linear-gradient(${r2(num(attr(kid(f, 'lin'), 'ang')) / 60000 + 90)}deg,${s})`; }
    if (f.localName === 'blipFill') { const u = ctx.img(attr(kid(f, 'blip'), 'embed')); return u ? `url("${u}") center/100% 100% no-repeat` : ''; }
    return '';
  }

  /* ---------- shapes ---------- */
  const poly = pts => 'M' + pts.map(p => p.map(r2).join(' ')).join('L') + 'Z';
  const oval = (x, y, w, h) => `M${r2(x)} ${r2(y + h / 2)}a${r2(w / 2)} ${r2(h / 2)} 0 1 1 ${r2(w)} 0a${r2(w / 2)} ${r2(h / 2)} 0 1 1 ${r2(-w)} 0Z`;
  const round = (w, h, a, b = a, c = a, d = a) => `M${r2(a)} 0H${r2(w - b)}Q${r2(w)} 0 ${r2(w)} ${r2(b)}V${r2(h - c)}Q${r2(w)} ${r2(h)} ${r2(w - c)} ${r2(h)}H${r2(d)}Q0 ${r2(h)} 0 ${r2(h - d)}V${r2(a)}Q0 0 ${r2(a)} 0Z`;
  const star = (n, w, h, k) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? k : 1; return [w / 2 + w / 2 * r * Math.cos(a), h / 2 + h / 2 * r * Math.sin(a)]; }));
  const open = d => ({ d, open: true });
  function preset(name, w, h, adj) {
    const s = Math.min(w, h), A = (i, d) => num(adj[i], d) / 100000;
    switch (name) {
      case 'roundRect': case 'flowChartAlternateProcess': return round(w, h, s * clamp(A(0, 16667), 0, .5));
      case 'round2SameRect': { const a = s * clamp(A(0, 16667), 0, .5), b = s * clamp(num(adj[1]) / 1e5, 0, .5); return round(w, h, a, a, b, b); }
      case 'round1Rect': return round(w, h, 0, s * clamp(A(0, 16667), 0, .5), 0, 0);
      case 'round2DiagRect': { const a = s * clamp(A(0, 16667), 0, .5), b = s * clamp(num(adj[1]) / 1e5, 0, .5); return round(w, h, a, b, a, b); }
      case 'snip1Rect': { const a = s * A(0, 16667); return poly([[0, 0], [w - a, 0], [w, a], [w, h], [0, h]]); }
      case 'ellipse': case 'flowChartConnector': return oval(0, 0, w, h);
      case 'donut': { const a = s * A(0, 25000); return oval(0, 0, w, h) + oval(a, a, w - 2 * a, h - 2 * a); }
      case 'triangle': case 'flowChartExtract': return poly([[w * A(0, 50000), 0], [w, h], [0, h]]);
      case 'rtTriangle': return poly([[0, 0], [w, h], [0, h]]);
      case 'diamond': case 'flowChartDecision': return poly([[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]);
      case 'parallelogram': case 'flowChartInputOutput': { const a = s * A(0, 25000); return poly([[a, 0], [w, 0], [w - a, h], [0, h]]); }
      case 'trapezoid': { const a = s * A(0, 25000); return poly([[a, 0], [w - a, 0], [w, h], [0, h]]); }
      case 'homePlate': { const a = s * A(0, 50000); return poly([[0, 0], [w - a, 0], [w, h / 2], [w - a, h], [0, h]]); }
      case 'chevron': { const a = s * A(0, 50000); return poly([[0, 0], [w - a, 0], [w, h / 2], [w - a, h], [0, h], [a, h / 2]]); }
      case 'pentagon': return poly([[w / 2, 0], [w, h * .382], [w * .809, h], [w * .191, h], [0, h * .382]]);
      case 'hexagon': { const a = s * A(0, 25000); return poly([[a, 0], [w - a, 0], [w, h / 2], [w - a, h], [a, h], [0, h / 2]]); }
      case 'octagon': { const a = s * A(0, 29289); return poly([[a, 0], [w - a, 0], [w, a], [w, h - a], [w - a, h], [a, h], [0, h - a], [0, a]]); }
      case 'plus': case 'mathPlus': { const a = s * A(0, 25000); return poly([[a, 0], [w - a, 0], [w - a, a], [w, a], [w, h - a], [w - a, h - a], [w - a, h], [a, h], [a, h - a], [0, h - a], [0, a], [a, a]]); }
      case 'rightArrow': case 'leftArrow': case 'leftRightArrow': { const y = h * (1 - A(0, 50000)) / 2, a = s * A(1, 50000), p = name === 'leftRightArrow' ? [[0, h / 2], [a, 0], [a, y], [w - a, y], [w - a, 0], [w, h / 2], [w - a, h], [w - a, h - y], [a, h - y], [a, h]] : [[0, y], [w - a, y], [w - a, 0], [w, h / 2], [w - a, h], [w - a, h - y], [0, h - y]]; return poly(name === 'leftArrow' ? p.map(([x, q]) => [w - x, q]) : p); }
      case 'downArrow': case 'upArrow': { const x = w * (1 - A(0, 50000)) / 2, a = s * A(1, 50000), p = [[x, 0], [w - x, 0], [w - x, h - a], [w, h - a], [w / 2, h], [0, h - a], [x, h - a]]; return poly(name === 'upArrow' ? p.map(([q, y]) => [q, h - y]) : p); }
      case 'star4': return star(4, w, h, .38); case 'star5': return star(5, w, h, .4); case 'star6': return star(6, w, h, .58); case 'star8': return star(8, w, h, .75);
      case 'can': { const a = s * A(0, 25000) / 2; return `M0 ${r2(a)}A${r2(w / 2)} ${r2(a)} 0 0 1 ${r2(w)} ${r2(a)}V${r2(h - a)}A${r2(w / 2)} ${r2(a)} 0 0 1 0 ${r2(h - a)}ZM0 ${r2(a)}A${r2(w / 2)} ${r2(a)} 0 0 0 ${r2(w)} ${r2(a)}`; }
      case 'wedgeRectCallout': case 'wedgeRoundRectCallout': { const x = w * (.5 + num(adj[0], -20833) / 1e5), y = h * (.5 + num(adj[1], 62500) / 1e5), c = clamp(x, w * .2, w * .8), e = y > h / 2 ? h : 0; return round(w, h, name === 'wedgeRectCallout' ? 0 : s * .1667) + poly([[c - w * .09, e], [x, y], [c + w * .09, e]]); }
      case 'line': case 'straightConnector1': return open(`M0 0L${r2(w)} ${r2(h)}`);
      case 'bentConnector2': return open(`M0 0H${r2(w)}V${r2(h)}`);
      case 'bentConnector3': case 'bentConnector4': case 'bentConnector5': return open(`M0 0H${r2(w * A(0, 50000))}V${r2(h)}H${r2(w)}`);
      case 'curvedConnector2': return open(`M0 0Q${r2(w)} 0 ${r2(w)} ${r2(h)}`);
      case 'curvedConnector3': case 'curvedConnector4': { const x = r2(w * A(0, 50000)); return open(`M0 0C${x} 0 ${x} ${r2(h)} ${r2(w)} ${r2(h)}`); }
      case 'arc': { const p = a => { const t = a / 60000 * Math.PI / 180; return [r2(w / 2 + w / 2 * Math.cos(t)), r2(h / 2 + h / 2 * Math.sin(t))].join(' '); }, a = num(adj[0], 16200000), b = num(adj[1], 0), sw = (b - a + 21600000) % 21600000; return open(`M${p(a)}A${r2(w / 2)} ${r2(h / 2)} 0 ${sw > 10800000 ? 1 : 0} 1 ${p(b)}`); }
      case 'leftBrace': return open(`M${r2(w)} 0Q${r2(w / 2)} 0 ${r2(w / 2)} ${r2(h * .08)}V${r2(h * .42)}Q${r2(w / 2)} ${r2(h / 2)} 0 ${r2(h / 2)}Q${r2(w / 2)} ${r2(h / 2)} ${r2(w / 2)} ${r2(h * .58)}V${r2(h * .92)}Q${r2(w / 2)} ${r2(h)} ${r2(w)} ${r2(h)}`);
      case 'rightBrace': return open(`M0 0Q${r2(w / 2)} 0 ${r2(w / 2)} ${r2(h * .08)}V${r2(h * .42)}Q${r2(w / 2)} ${r2(h / 2)} ${r2(w)} ${r2(h / 2)}Q${r2(w / 2)} ${r2(h / 2)} ${r2(w / 2)} ${r2(h * .58)}V${r2(h * .92)}Q${r2(w / 2)} ${r2(h)} 0 ${r2(h)}`);
      case 'leftBracket': return open(`M${r2(w)} 0Q0 0 0 ${r2(h * .08)}V${r2(h * .92)}Q0 ${r2(h)} ${r2(w)} ${r2(h)}`);
      case 'rightBracket': return open(`M0 0Q${r2(w)} 0 ${r2(w)} ${r2(h * .08)}V${r2(h * .92)}Q${r2(w)} ${r2(h)} 0 ${r2(h)}`);
      case 'cloud': case 'cloudCallout': return oval(0, h * .3, w * .4, h * .55) + oval(w * .2, 0, w * .45, h * .7) + oval(w * .5, h * .1, w * .4, h * .6) + oval(w * .6, h * .35, w * .4, h * .5) + oval(w * .22, h * .4, w * .5, h * .6);
      default: return `M0 0H${r2(w)}V${r2(h)}H0Z`;
    }
  }
  /* freeform shapes: points can be numbers or small named formulas */
  function freeform(g, w, h) {
    const W = w * EMU, H = h * EMU, V = { w: W, h: H, l: 0, t: 0, r: W, b: H, hc: W / 2, vc: H / 2, wd2: W / 2, hd2: H / 2, wd4: W / 4, hd4: H / 4, ss: Math.min(W, H), ls: Math.max(W, H), cd2: 108e5, cd4: 54e5, '3cd4': 162e5 };
    const v = x => x in V ? V[x] : num(x), rad = a => a / 60000 * Math.PI / 180;
    for (const k of ['avLst', 'gdLst']) for (const gd of kids(kid(g, k), 'gd')) { const [op, a, b, c] = (attr(gd, 'fmla') || '').split(/\s+/), x = v(a), y = v(b), z = v(c);
      V[attr(gd, 'name')] = { val: x, '*/': x * y / (z || 1), '+-': x + y - z, '+/': (x + y) / (z || 1), '?:': x > 0 ? y : z, abs: Math.abs(x), max: Math.max(x, y), min: Math.min(x, y), pin: Math.max(x, Math.min(y, z)), sqrt: Math.sqrt(Math.abs(x)), sin: x * Math.sin(rad(y)), cos: x * Math.cos(rad(y)), tan: x * Math.tan(rad(y)), mod: Math.hypot(x, y, z), at2: Math.atan2(y, x) * 180 / Math.PI * 60000 }[op] ?? 0; }
    return kids(kid(g, 'pathLst'), 'path').map(p => {
      const sx = w / (num(attr(p, 'w')) || W), sy = h / (num(attr(p, 'h')) || H), P = n => [v(attr(n, 'x')) * sx, v(attr(n, 'y')) * sy]; let d = '', cur = [0, 0];
      for (const c of p.children) { const pts = kids(c, 'pt').map(P), s = pts.map(q => q.map(r2).join(' ')).join(' '); switch (c.localName) {
        case 'moveTo': d += 'M' + s; break; case 'lnTo': d += 'L' + s; break; case 'cubicBezTo': d += 'C' + s; break; case 'quadBezTo': d += 'Q' + s; break; case 'close': d += 'Z'; break;
        case 'arcTo': { const rx = v(attr(c, 'wR')) * sx, ry = v(attr(c, 'hR')) * sy, a = rad(v(attr(c, 'stAng'))), sw = clamp(rad(v(attr(c, 'swAng'))), -6.28, 6.28), end = [cur[0] - rx * Math.cos(a) + rx * Math.cos(a + sw), cur[1] - ry * Math.sin(a) + ry * Math.sin(a + sw)]; d += `A${r2(rx)} ${r2(ry)} 0 ${Math.abs(sw) > Math.PI ? 1 : 0} ${sw > 0 ? 1 : 0} ${end.map(r2).join(' ')}`; pts.push(end); break; } }
        if (pts.length) cur = pts.at(-1); }
      return { d, open: attr(p, 'fill') === 'none' };
    });
  }

  /* ---------- text ---------- */
  const FONT_FALL = f => /mono|consol|courier/i.test(f) ? 'Consolas,monospace' : /times|georgia|garamond|cambria|serif/i.test(f) && !/sans/i.test(f) ? 'Georgia,serif' : /aptos/i.test(f) ? "OfvAptos,'Segoe UI',Calibri,Arial,sans-serif" : 'Calibri,Carlito,Arial,sans-serif';
  function fontCss(t, ctx) {
    let f = t; const m = /^\+(mj|mn)-/.exec(f || ''); if (m) f = ctx.fonts[m[1]]; if (!f || !/^[\w .()\-]{2,60}$/.test(f)) return '';
    const plain = f.replace(/\s*\(.*?\)|\s+Bold$/g, '').trim(); return `'${f}'${plain !== f ? `,'${plain}'` : ''},${FONT_FALL(f)}`;
  }
  function runProps(list, ctx) { // later entries win
    const o = {}; for (const r of list) if (r) { for (const a of r.attributes) switch (a.localName) { case 'sz': o.sz = num(a.value) / 100; break; case 'b': o.b = yes(a.value); break; case 'i': o.i = yes(a.value); break; case 'u': o.u = a.value !== 'none'; break; case 'strike': o.s = a.value !== 'noStrike'; break; case 'cap': o.cap = a.value; break; case 'spc': o.spc = num(a.value) / 100; break; case 'baseline': o.base = num(a.value); break; }
      const f = kid(r, 'solidFill'), g = kid(r, 'gradFill'); if (f) o.color = colour(f, ctx) || o.color; else if (g) o.color = stops(g, ctx)[0]?.[1] || o.color;
      const l = attr(kid(r, 'latin'), 'typeface'); if (l) o.font = fontCss(l, ctx) || o.font; const h = kid(r, 'highlight'); if (h) o.hi = colour(h, ctx); }
    return o;
  }
  const NUMF = (n, t) => { const low = k => { let s = ''; while (k > 0) { k--; s = String.fromCharCode(97 + k % 26) + s; k = Math.floor(k / 26); } return s; }, rom = k => { let s = ''; for (const [v, r] of [[100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (k >= v) { s += r; k -= v; } return s; };
    let s = /^alphaLc/.test(t) ? low(n) : /^alphaUc/.test(t) ? low(n).toUpperCase() : /^romanLc/.test(t) ? rom(n) : /^romanUc/.test(t) ? rom(n).toUpperCase() : String(n); return /ParenBoth$/.test(t) ? `(${s})` : /ParenR$/.test(t) ? s + ')' : /Period$/.test(t) ? s + '.' : s; };
  function textHTML(tx, inherit, ctx, o = {}) {
    const ls = [...inherit, kid(tx, 'lstStyle')].filter(Boolean), body = kid(tx, 'bodyPr'), fit = kid(body, 'normAutofit'), k = fit ? num(attr(fit, 'fontScale'), 100000) / 100000 : 1, red = fit ? num(attr(fit, 'lnSpcReduction')) / 100000 : 0, u = ctx.u, counts = [];
    return kids(tx, 'p').map(p => {
      const pp = kid(p, 'pPr'), lvl = clamp(num(attr(pp, 'lvl')), 0, 8), chain = [...ls.flatMap(l => [kid(l, 'defPPr'), kid(l, `lvl${lvl + 1}pPr`)]), pp].filter(Boolean);
      const A = a => { for (let i = chain.length - 1; i >= 0; i--) { const v = attr(chain[i], a); if (v != null) return v; } return null; }, C = (...names) => { for (let i = chain.length - 1; i >= 0; i--) { const c = [...chain[i].children].find(x => names.includes(x.localName)); if (c) return c; } return null; };
      const base = [...(o.run || []), ...chain.filter(c => c !== pp).map(c => kid(c, 'defRPr'))], runs = [...p.children].filter(x => /^(r|br|fld|AlternateContent|m)$/.test(x.localName)), endR = kid(p, 'endParaRPr');
      const first = runProps([...base, kid(runs.find(r => r.localName !== 'br'), 'rPr') || endR], ctx), sz = (first.sz || 18) * k; let big = sz;
      const css = (q, f) => { const z = (q.sz || 18) * k; if (z > big) big = z; const line = [q.u && 'underline', q.s && 'line-through'].filter(Boolean).join(' ');
        return [z !== sz || f ? `font-size:${u(z * (q.base ? .66 : 1))}` : q.base ? 'font-size:.66em' : '', q.base ? `vertical-align:${q.base > 0 ? 'super' : 'sub'}` : '', q.b ? 'font-weight:700' : '', q.i ? 'font-style:italic' : '', q.color ? `color:${q.color}` : '', q.font ? `font-family:${q.font}` : '', line ? `text-decoration:${line}` : '', q.spc ? `letter-spacing:${u(q.spc)}` : '', q.cap === 'all' ? 'text-transform:uppercase' : q.cap === 'small' ? 'font-variant:small-caps' : '', q.hi ? `background:${q.hi}` : ''].filter(Boolean).join(';'); };
      const h = runs.map(r => {
        if (r.localName === 'br') return '<br>'; if (r.localName === 'AlternateContent' || r.localName === 'm') return `<i contenteditable="false">${esc(all(r, 't').map(t => t.textContent).join('') || r.textContent)}</i>`;
        const rp = kid(r, 'rPr'), q = runProps([...base, rp], ctx), link = kid(rp, 'hlinkClick'), t = esc(kid(r, 't')?.textContent || '').replace(/_x000D_|\v/gi, ''); let href = '';
        if (link) { const url = ctx.rels[attr(link, 'id')]; q.color = ctx.theme.hlink ? '#' + ctx.theme.hlink : q.color; q.u = true; if (url?.ext && /^(https?:|mailto:)/i.test(url.t)) href = url.t; }
        const s = `<span style="${esc(css(q))}"${r.localName === 'fld' ? ' contenteditable="false"' : ''}>${t}</span>`; return href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${s}</a>` : s; }).join('');
      const bu = C('buNone', 'buChar', 'buAutoNum', 'buBlip'), empty = !h, L = num(A('marL')) / EMU, I = num(A('indent')) / EMU; let mark = '';
      if (bu && !empty) { if (bu.localName === 'buChar') { mark = attr(bu, 'char') || '•'; if (/wingdings|symbol/i.test(attr(C('buFont', 'buFontTx'), 'typeface') || '') || /[\uf000-\uf0ff]/.test(mark)) mark = { '§': '▪', 'Ø': '➢', 'ü': '✓', 'q': '❑', 'v': '❖', 'à': '→', '-': '-' }[mark.replace(/[\uf000-\uf0ff]/, c => String.fromCharCode(c.charCodeAt(0) & 255))] || '•'; } else if (bu.localName === 'buBlip') mark = '•'; }
      if (bu?.localName === 'buAutoNum' && !empty) { counts[lvl] = (counts[lvl] ?? num(attr(bu, 'startAt'), 1) - 1) + 1; counts.length = lvl + 1; mark = NUMF(counts[lvl], attr(bu, 'type') || ''); } else if (!empty) counts.length = Math.min(counts.length, lvl);
      const ln = C('lnSpc'), pct = attr(kid(ln, 'spcPct'), 'val'), pts = attr(kid(ln, 'spcPts'), 'val'), gap = n => { const c = C(n); if (!c) return 0; const a = attr(kid(c, 'spcPts'), 'val'), b = attr(kid(c, 'spcPct'), 'val'); return a != null ? num(a) / 100 : num(b) / 1e5 * big * 1.2; };
      const lh = pts != null ? u(num(pts) / 100 * k) : r2(1.2 * Math.max(.5, (pct != null ? num(/%$/.test(pct) ? parseFloat(pct) * 1000 : pct, 1e5) / 1e5 : 1) - red)), bc = colour(C('buClr', 'buClrTx'), ctx), bz = num(attr(C('buSzPct', 'buSzTx'), 'val')) / 1e5, before = gap('spcBef'), after = gap('spcAft');
      const st = [`font-size:${u(sz)}`, `line-height:${lh}`, first.color ? `color:${first.color}` : '', first.font ? `font-family:${first.font}` : '', { ctr: 'text-align:center', r: 'text-align:right', just: 'text-align:justify', dist: 'text-align:justify' }[A('algn')] || '', yes(A('rtl')) ? 'direction:rtl' : '', before ? `margin-top:${u(before)}` : '', after ? `margin-bottom:${u(after)}` : '', L ? `padding-left:${u(L)}` : '', I ? `text-indent:${u(I)}` : '', mark ? `--bw:${I < 0 ? u(-I) : '1.2em'}` : '', mark && bc ? `--bc:${bc}` : '', mark && bz ? `--bz:${r2(bz)}em` : ''].filter(Boolean).join(';');
      const id = o.edit?.get(p); return `<p style="${esc(st)}"${mark ? ` data-b="${esc(mark)}"` : ''}${id != null ? ` data-p="${id}"` : ''}>${h || '<br>'}</p>`;
    }).join('');
  }

  /* ---------- slides ---------- */
  const PHT = { ctrTitle: 'title', subTitle: 'body', obj: 'body', '': 'body' }, phType = t => PHT[t || ''] || t;
  async function slidesHTML(zip, urlOf = b => URL.createObjectURL(b)) {
    const cache = {}, urls = [], imgs = {};
    const xml = async p => { if (p in cache) return cache[p]; const f = zip.file(p); return cache[p] = f ? parse(await f.async('text')).documentElement : null; };
    const relsOf = async p => { const r = await xml(p.replace(/([^/]+)$/, '_rels/$1.rels')), out = {}; if (r) for (const x of r.children) { const ext = x.getAttribute('TargetMode') === 'External', t = x.getAttribute('Target') || ''; out[x.getAttribute('Id')] = { t: ext ? t : join(p, t), ext, type: (x.getAttribute('Type') || '').split('/').pop() }; } return out; };
    const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', bmp: 'image/bmp', webp: 'image/webp', svg: 'image/svg+xml' };
    const loadImgs = async rels => { for (const r of Object.values(rels)) { const ext = /\.(\w+)$/.exec(r.t)?.[1]?.toLowerCase(); if (r.ext || r.t in imgs || !TYPES[ext]) continue; const f = zip.file(r.t); if (f) urls.push(imgs[r.t] = urlOf(new Blob([await f.async('uint8array')], { type: TYPES[ext] }))); } };
    const pres = await xml('ppt/presentation.xml'); if (!pres) throw new Error('This PowerPoint file could not be read.');
    const prels = await relsOf('ppt/presentation.xml'), size = kid(pres, 'sldSz'), W = num(attr(size, 'cx'), 12192000) / EMU, H = num(attr(size, 'cy'), 6858000) / EMU;
    const u = pt => r2(pt / W * 10000) / 100 + 'cqw', tstyles = await xml('ppt/tableStyles.xml'), byRel = (rels, type) => Object.values(rels).find(r => r.type === type)?.t;
    const list = kids(kid(pres, 'sldIdLst'), 'sldId').map(s => { for (const a of s.attributes) if (a.localName === 'id' && a.prefix) return prels[a.value]?.t; }).filter(Boolean);
    let uid = 0; const out = [];

    async function part(path) { // a slide, layout or master with its relations and pictures loaded
      if (!path) return null; const node = await xml(path); if (!node) return null; const rels = await relsOf(path); await loadImgs(rels); return { path, node, rels };
    }
    for (const [i, path] of list.entries()) {
      const slide = await part(path); if (!slide) continue;
      const layout = await part(byRel(slide.rels, 'slideLayout')), master = await part(layout && byRel(layout.rels, 'slideMaster')), theme = await xml(master && byRel(master.rels, 'theme') || 'ppt/theme/theme1.xml');
      const el = kid(theme, 'themeElements'), T = {}; for (const c of kid(el, 'clrScheme')?.children || []) T[c.localName] = bare(colour(c, { theme: {}, map: {} }));
      const map = { bg1: 'lt1', tx1: 'dk1', bg2: 'lt2', tx2: 'dk2' }; for (const m of [kid(master?.node, 'clrMap'), at(layout?.node, 'clrMapOvr', 'overrideClrMapping'), at(slide.node, 'clrMapOvr', 'overrideClrMapping')]) if (m) for (const a of m.attributes) map[a.localName] = a.value;
      const fonts = { mj: attr(at(el, 'fontScheme', 'majorFont', 'latin'), 'typeface'), mn: attr(at(el, 'fontScheme', 'minorFont', 'latin'), 'typeface') }, fmt = kid(el, 'fmtScheme');
      const edit = new Map(all(slide.node, 'p').filter(p => p.namespaceURI?.includes('drawingml')).map((p, n) => [p, n]));
      const ctxOf = p => ({ theme: T, map, fonts, u, rels: p.rels, img: id => imgs[p.rels[id]?.t] || '' }), themed = (ref, group, ctx) => { const n = num(attr(ref, 'idx')); if (!ref || !n) return null; const g = kid(fmt, n > 1000 ? 'bgFillStyleLst' : group), f = g?.children[(n > 1000 ? n - 1001 : n - 1)]; return f ? { f, ctx: { ...ctx, ph: bare(colour(ref, ctx)) } } : null; };
      const phOf = n => { for (const c of n.children) if (/^nv/.test(c.localName)) return at(c, 'nvPr', 'ph'); return null; };
      const findPh = (p, ph, byIdx) => { if (!p || !ph) return null; const tree = at(p.node, 'cSld', 'spTree'), type = attr(ph, 'type') || '', idx = attr(ph, 'idx'), all = kids(tree, 'sp').map(s => [s, phOf(s)]).filter(x => x[1]); return (byIdx && idx != null && all.find(([, q]) => attr(q, 'idx') === idx) || all.find(([, q]) => (attr(q, 'type') || '') === type && type) || all.find(([, q]) => phType(attr(q, 'type')) === phType(type)))?.[0] || null; };

      const box = (x, g) => { if (!x) return null; const o = kid(x, 'off'), e = kid(x, 'ext'); if (!o || !e) return null; return { x: (num(attr(o, 'x')) - g.x) * g.sx / EMU, y: (num(attr(o, 'y')) - g.y) * g.sy / EMU, w: num(attr(e, 'cx')) * g.sx / EMU, h: num(attr(e, 'cy')) * g.sy / EMU, rot: num(attr(x, 'rot')) / 60000, fh: yes(attr(x, 'flipH')), fv: yes(attr(x, 'flipV')) }; };
      const place = (b, extra = '') => `left:${u(b.x)};top:${u(b.y)};width:${u(b.w)};height:${u(b.h)}${b.rot ? `;transform:rotate(${r2(b.rot)}deg)` : ''}${extra}`;

      function svg(paths, b, pr, style, ctx, grp) {
        let f = fillOf(pr), fc = ctx; if (!f) { const t = themed(kid(style, 'fillRef'), 'fillStyleLst', ctx); if (t) { f = t.f; fc = t.ctx; } } if (f?.localName === 'grpFill') f = grp;
        const ln = kid(pr, 'ln'), t2 = themed(kid(style, 'lnRef'), 'lnStyleLst', ctx); let lf = fillOf(ln), lc = ctx; if (!lf && t2) { lf = fillOf(t2.f); lc = t2.ctx; }
        const stroke = !lf || lf.localName === 'noFill' ? '' : lf.localName === 'gradFill' ? stops(lf, lc)[0]?.[1] : colour(lf, lc), sw = Math.max(.25, num(attr(ln, 'w') ?? attr(t2?.f, 'w'), 9525) / EMU), dash = attr(kid(ln, 'prstDash') || kid(t2?.f, 'prstDash'), 'val');
        let defs = '', fill = 'none';
        if (f?.localName === 'solidFill' || f?.localName === 'pattFill') fill = cssFill(f, fc) || 'none';
        else if (f?.localName === 'gradFill') { const id = 'og' + i + '-' + ++uid, s = stops(f, fc).map(([p, c]) => `<stop offset="${r2(p)}" stop-color="${c}"/>`).join(''), a = num(attr(kid(f, 'lin'), 'ang')) / 60000 * Math.PI / 180, dx = Math.cos(a) / 2, dy = Math.sin(a) / 2; defs += kid(f, 'path') ? `<radialGradient id="${id}">${s}</radialGradient>` : `<linearGradient id="${id}" x1="${r2(.5 - dx)}" y1="${r2(.5 - dy)}" x2="${r2(.5 + dx)}" y2="${r2(.5 + dy)}">${s}</linearGradient>`; fill = `url(#${id})`; }
        else if (f?.localName === 'blipFill') { const src = fc.img(attr(kid(f, 'blip'), 'embed')), op = num(attr(at(f, 'blip', 'alphaModFix'), 'amt'), 1e5) / 1e5; if (src && op > 0) { const id = 'og' + i + '-' + ++uid, q = kid(kid(f, 'stretch'), 'fillRect') || kid(f, 'srcRect'), m = a => num(attr(q, a)) / 1e5, l = m('l') * b.w, t = m('t') * b.h; defs += `<clipPath id="${id}"><path d="${paths.map(p => p.d).join('')}"/></clipPath>`; fill = 'none'; paths = [{ img: `<image href="${esc(src)}" x="${r2(l)}" y="${r2(t)}" width="${r2(b.w - l - m('r') * b.w)}" height="${r2(b.h - t - m('b') * b.h)}" preserveAspectRatio="none"${op < 1 ? ` opacity="${r2(op)}"` : ''} clip-path="url(#${id})"/>` }, ...paths]; } }
        if (fill === 'none' && !stroke && !paths.some(p => p.img)) return '';
        const end = (n, start) => { const e = kid(ln, n), ty = attr(e, 'type'); if (!stroke || !ty || ty === 'none') return ''; const id = 'og' + i + '-' + ++uid; defs += `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${sw < 1.5 ? 6 : 4}" markerHeight="${sw < 1.5 ? 6 : 4}" orient="auto-start-reverse">${ty === 'oval' ? `<circle cx="5" cy="5" r="4" fill="${stroke}"/>` : `<path d="M0 0L10 5L0 10Z" fill="${stroke}"/>`}</marker>`; return ` marker-${start ? 'start' : 'end'}="url(#${id})"`; };
        const m1 = end('headEnd', true), m2 = end('tailEnd', false), da = { dash: [4, 3], lgDash: [8, 3], sysDash: [3, 1], dot: [1, 3], sysDot: [1, 1], dashDot: [4, 3, 1, 3], lgDashDot: [8, 3, 1, 3] }[dash], w = Math.max(b.w, 1), h = Math.max(b.h, 1);
        const line = stroke ? ` stroke="${stroke}" stroke-width="${r2(sw)}"${da ? ` stroke-dasharray="${da.map(x => r2(x * sw)).join(' ')}"` : ''}` : '';
        const sh = at(pr, 'effectLst', 'outerShdw'), sc = sh && colour(sh, ctx), sd = num(attr(sh, 'dist')) / EMU, sa = num(attr(sh, 'dir')) / 60000 * Math.PI / 180, flip = b.fh || b.fv ? `transform:scale(${b.fh ? -1 : 1},${b.fv ? -1 : 1})` : '';
        return `<svg viewBox="0 0 ${r2(w)} ${r2(h)}" preserveAspectRatio="none" aria-hidden="true" style="width:${u(w)};height:${u(h)};${flip}${sc ? `;filter:drop-shadow(${u(sd * Math.cos(sa))} ${u(sd * Math.sin(sa))} ${u(num(attr(sh, 'blurRad')) / EMU / 2)} ${sc})` : ''}">${defs ? `<defs>${defs}</defs>` : ''}${paths.map(p => p.img || `<path d="${p.d}" fill="${p.open ? 'none' : fill}" fill-rule="evenodd"${line}${m1}${m2}/>`).join('')}</svg>`;
      }
      function shape(n, p, ctx, g, own, grp) {
        const pr = kid(n, 'spPr'), ph = phOf(n), lay = own ? findPh(layout, ph, true) : null, mas = findPh(master, lay ? phOf(lay) : ph, false), style = kid(n, 'style'), up = [n, lay, mas].filter(Boolean);
        const b = box(kid(pr, 'xfrm'), g) || box(at(lay, 'spPr', 'xfrm'), { x: 0, y: 0, sx: 1, sy: 1 }) || box(at(mas, 'spPr', 'xfrm'), { x: 0, y: 0, sx: 1, sy: 1 }); if (!b) return '';
        const src = up.map(x => kid(x, 'spPr')).find(x => fillOf(x)) || pr, geo = up.map(x => at(x, 'spPr')).find(x => kid(x, 'prstGeom') || kid(x, 'custGeom')) || pr, cg = kid(geo, 'custGeom'), pg = kid(geo, 'prstGeom'), name = attr(pg, 'prst') || 'rect', adj = kids(kid(pg, 'avLst'), 'gd').map(a => (attr(a, 'fmla') || '').replace('val ', ''));
        const one = cg ? null : preset(name, b.w, b.h, adj), paths = cg ? freeform(cg, b.w, b.h) : [typeof one === 'string' ? { d: one } : one];
        const draw = src === pr ? pr : { children: [...(pr?.children || []), fillOf(src)], attributes: [] }; // the fill can come from the layout
        let h = svg(paths, b, draw, style, ctx, grp); const tx = kid(n, 'txBody'), sm = !tx && kid(n, 'txXfrm');
        if (tx && (own || tx.textContent.trim())) {
          const bodies = up.map(x => at(x, 'txBody', 'bodyPr')).filter(Boolean), B = (a, d) => { for (const q of bodies) { const v = attr(q, a); if (v != null) return v; } return d; }, inset = name === 'ellipse' ? .1464 : name === 'diamond' ? .25 : 0;
          const type = phType(attr(lay ? phOf(lay) : ph, 'type')), ms = kid(master?.node, 'txStyles'), base = !ph ? [kid(pres, 'defaultTextStyle')] : [kid(ms, type === 'title' ? 'titleStyle' : type === 'body' ? 'bodyStyle' : 'otherStyle')];
          const inherit = [...base, at(mas, 'txBody', 'lstStyle'), at(lay, 'txBody', 'lstStyle')].filter(Boolean), fr = kid(style, 'fontRef'), run = [];
          const dflt = fr && colour(fr, ctx) || '#' + (T[map.tx1] || '000000'); const vert = B('vert', 'horz'), anchor = { ctr: 'center', b: 'flex-end' }[B('anchor', 't')] || 'flex-start', ins = ['tIns', 'rIns', 'bIns', 'lIns'].map((a, q) => u(num(B(a, q % 2 ? 91440 : 45720)) / EMU + (q % 2 ? b.w : b.h) * inset)).join(' ');
          const t = textHTML(tx, inherit, ctx, { run, edit: own && p === slide ? edit : null });
          h += `<div class="ofv-tx" style="color:${dflt};${esc(fontCss('+mn-lt', ctx) ? 'font-family:' + fontCss('+mn-lt', ctx) + ';' : '')}justify-content:${anchor};padding:${ins}${B('wrap', 'square') === 'none' ? ';--ws:pre' : ''}${vert === 'vert' || vert === 'eaVert' ? ';writing-mode:vertical-rl' : vert === 'vert270' ? ';writing-mode:vertical-rl;transform:rotate(180deg)' : ''}"${ph && own && !tx.textContent.trim() ? ` data-hint="${esc(type === 'title' ? 'Add title' : 'Add text')}"` : ''}>${yes(B('anchorCtr', '0')) ? `<div style="align-self:center">${t}</div>` : t}</div>`;
        }
        return h ? `<div class="ofv-sh" style="${place(b)}">${h}</div>` : '';
      }
      function picture(n, ctx, g) {
        const pr = kid(n, 'spPr'), b = box(kid(pr, 'xfrm'), g); if (!b) return ''; const bf = kid(n, 'blipFill'), blip = kid(bf, 'blip'), sv = all(blip, 'svgBlip')[0], src = ctx.img(attr(blip, 'embed')) || ctx.img(attr(sv, 'embed')), q = kid(bf, 'srcRect'), [l, t, r, m] = ['l', 't', 'r', 'b'].map(a => num(attr(q, a)) / 1e5), alpha = num(attr(kid(blip, 'alphaModFix'), 'amt'), 1e5) / 1e5;
        const pg = attr(kid(pr, 'prstGeom'), 'prst'), rad = pg === 'ellipse' ? '50%' : pg === 'roundRect' ? u(Math.min(b.w, b.h) * num(attr(at(pr, 'prstGeom', 'avLst', 'gd'), 'fmla')?.replace('val ', ''), 16667) / 1e5) : '', ln = kid(pr, 'ln'), lc = colour(kid(ln, 'solidFill'), ctx), fw = 1 - l - r || 1, fh = 1 - t - m || 1;
        const cut = kid(pr, 'custGeom') ? freeform(kid(pr, 'custGeom'), b.w, b.h).map(x => x.d).join('') : pg && !/^(rect|ellipse|roundRect)$/.test(pg) ? preset(pg, b.w, b.h, kids(at(pr, 'prstGeom', 'avLst'), 'gd').map(a => (attr(a, 'fmla') || '').replace('val ', ''))) : '', cid = typeof cut === 'string' && cut ? 'og' + i + '-' + ++uid : '';
        const im = src ? `<img src="${esc(src)}" alt="${esc(attr(at(n, 'nvPicPr', 'cNvPr'), 'descr') || '')}" loading="lazy" style="left:${r2(-l / fw * 100)}%;top:${r2(-t / fh * 100)}%;width:${r2(100 / fw)}%;height:${r2(100 / fh)}%">` : '<span class="ofv-no">Picture type not supported</span>';
        return `<div class="ofv-sh ofv-pic" style="${place({ ...b, rot: b.rot })}${rad ? `;border-radius:${rad}` : ''}${alpha < 1 ? `;opacity:${r2(alpha)}` : ''}${cid ? `;clip-path:url(#${cid})` : ''}${lc ? `;outline:${u(num(attr(ln, 'w'), 9525) / EMU)} solid ${lc}` : ''}">${cid ? `<svg width="0" height="0" aria-hidden="true"><clipPath id="${cid}" clipPathUnits="objectBoundingBox"><path transform="scale(${1 / Math.max(b.w, 1)} ${1 / Math.max(b.h, 1)})" d="${cut}"/></clipPath></svg>` : ''}${b.fh || b.fv ? `<div class="ofv-flip" style="transform:scale(${b.fh ? -1 : 1},${b.fv ? -1 : 1})">${im}</div>` : im}</div>`;
      }
      function table(t, b, ctx) {
        const cols = kids(kid(t, 'tblGrid'), 'gridCol').map(c => num(attr(c, 'w'))), sum = cols.reduce((a, c) => a + c, 0) || 1, pr = kid(t, 'tblPr'), sid = kid(pr, 'tableStyleId')?.textContent || '', st = kids(tstyles, 'tblStyle').find(s => attr(s, 'styleId') === sid), rows = kids(t, 'tr'), med = sid === '{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}' && !st;
        const parts = (r, c) => ['wholeTbl', yes(attr(pr, 'bandRow')) && ((r - (yes(attr(pr, 'firstRow')) ? 1 : 0)) % 2 === 0 ? 'band1H' : 'band2H'), yes(attr(pr, 'firstCol')) && c === 0 && 'firstCol', yes(attr(pr, 'lastRow')) && r === rows.length - 1 && 'lastRow', yes(attr(pr, 'firstRow')) && r === 0 && 'firstRow'].filter(Boolean);
        return `<table class="ofv-tb" style="width:${u(b.w)}"><colgroup>${cols.map(c => `<col style="width:${r2(c / sum * 100)}%">`).join('')}</colgroup>${rows.map((r, ri) => `<tr style="height:${u(num(attr(r, 'h')) / EMU)}">${kids(r, 'tc').map((c, ci) => {
          if (yes(attr(c, 'hMerge')) || yes(attr(c, 'vMerge'))) return ''; const cp = kid(c, 'tcPr'), ps = parts(ri, ci).map(x => kid(st, x)).filter(Boolean), head = med && ri === 0 && yes(attr(pr, 'firstRow')); let bg = cssFill(fillOf(cp), ctx), color = '', bold = false; const bd = {};
          for (const x of ps) { const f = at(x, 'tcStyle', 'fill'), tx = kid(x, 'tcTxStyle'); if (!fillOf(cp) && f) bg = cssFill(fillOf(f), ctx) || bg; const cc = colour(tx, ctx); if (cc) color = cc; if (attr(tx, 'b') === 'on') bold = true; const bs = at(x, 'tcStyle', 'tcBdr'); if (bs) for (const s of bs.children) { const l = kid(s, 'ln'), v = colour(kid(l, 'solidFill'), ctx), line = v ? `${u(num(attr(l, 'w'), 12700) / EMU)} solid ${v}` : ''; for (const q of { left: ['left'], right: ['right'], top: ['top'], bottom: ['bottom'], insideH: ['top', 'bottom'], insideV: ['left', 'right'] }[s.localName] || []) if (line) bd[q] = line; } }
          if (med) { if (!fillOf(cp)) bg = head ? '#' + T.accent1 : colour(parse(`<x><a><schemeClr val="accent1"><tint val="${ri % 2 ? 40000 : 20000}"/></schemeClr></a></x>`).documentElement.firstChild, ctx); if (head) { color = '#' + (T.lt1 || 'FFFFFF'); bold = true; } for (const q of ['left', 'right', 'top', 'bottom']) bd[q] = `${u(1)} solid #${T.lt1 || 'FFFFFF'}`; }
          for (const [tag, q] of [['lnL', 'left'], ['lnR', 'right'], ['lnT', 'top'], ['lnB', 'bottom']]) { const l = kid(cp, tag); if (!l) continue; const v = colour(kid(l, 'solidFill'), ctx); bd[q] = v ? `${u(num(attr(l, 'w'), 12700) / EMU)} solid ${v}` : '0'; }
          const m = [['marT', 45720], ['marR', 91440], ['marB', 45720], ['marL', 91440]].map(([a, d]) => u(num(attr(cp, a), d) / EMU)).join(' '), cs = num(attr(c, 'gridSpan'), 1), rs = num(attr(c, 'rowSpan'), 1);
          return `<td${cs > 1 ? ` colspan="${cs}"` : ''}${rs > 1 ? ` rowspan="${rs}"` : ''} style="padding:${m};vertical-align:${{ ctr: 'middle', b: 'bottom' }[attr(cp, 'anchor')] || 'top'};color:${color || '#' + (T[map.tx1] || '000000')};${esc('font-family:' + (fontCss('+mn-lt', ctx) || 'inherit'))}${bold ? ';font-weight:700' : ''}${bg ? `;background:${esc(bg)}` : ''}${Object.entries(bd).map(([q, v]) => `;border-${q}:${v}`).join('')}">${textHTML(kid(c, 'txBody'), [kid(pres, 'defaultTextStyle')].filter(Boolean), { ...ctx }, { edit }).replace(color ? /(<p style="[^"]*?);color:#[0-9a-f]+/g : /$^/g, '$1')}</td>`; }).join('')}</tr>`).join('')}</table>`;
      }
      async function tree(nodes, p, g, own, grp) {
        const ctx = ctxOf(p); let h = '';
        for (let n of nodes) {
          if (n.localName === 'AlternateContent') { const fb = kid(n, 'Fallback'), ch = kid(n, 'Choice'); h += await tree([...(fb?.children.length ? fb : ch)?.children || []], p, g, own, grp); continue; }
          const nv = [...n.children].find(c => /^nv/.test(c.localName)); if (nv && yes(attr(kid(nv, 'cNvPr'), 'hidden'))) continue;
          if (!own && phOf(n)) continue;
          if (n.localName === 'sp' || n.localName === 'cxnSp') h += shape(n, p, ctx, g, own, grp);
          else if (n.localName === 'pic') h += picture(n, ctx, g);
          else if (n.localName === 'grpSp') {
            const gp = kid(n, 'grpSpPr'), x = kid(gp, 'xfrm'), b = box(x, g), co = kid(x, 'chOff'), ce = kid(x, 'chExt'), gf = fillOf(gp), inner = [...n.children].filter(c => !/^(nvGrpSpPr|grpSpPr)$/.test(c.localName)), nf = gf?.localName === 'grpFill' ? grp : gf || grp;
            if (!b) { h += await tree(inner, p, g, own, nf); continue; }
            const g2 = { x: num(attr(co, 'x')), y: num(attr(co, 'y')), sx: b.w * EMU / (num(attr(ce, 'cx')) || b.w * EMU || 1), sy: b.h * EMU / (num(attr(ce, 'cy')) || b.h * EMU || 1) };
            h += `<div class="ofv-sh" style="${place(b).replace(/;transform.*/, '')}${b.rot || b.fh || b.fv ? `;transform:rotate(${r2(b.rot)}deg) scale(${b.fh ? -1 : 1},${b.fv ? -1 : 1})` : ''}">${await tree(inner, p, g2, own, nf)}</div>`;
          } else if (n.localName === 'graphicFrame') {
            const b = box(kid(n, 'xfrm'), g), d = at(n, 'graphic', 'graphicData'); if (!b || !d) continue; const t = kid(d, 'tbl');
            if (t) { h += `<div class="ofv-sh" style="${place(b)}">${table(t, b, ctx)}</div>`; continue; }
            if (/diagram/.test(attr(d, 'uri') || '')) { const dr = Object.values(p.rels).filter(r => r.type === 'diagramDrawing'), at0 = all(p.node, 'relIds').indexOf(all(d, 'relIds')[0]), q = await part((dr[at0] || dr[0])?.t); if (q) { h += `<div class="ofv-sh" style="${place(b)}">${await tree([...kid(q.node, 'spTree')?.children || []].filter(c => !/^(nvGrpSpPr|grpSpPr)$/.test(c.localName)), q, { x: 0, y: 0, sx: g.sx, sy: g.sy }, false, null)}</div>`; continue; } }
            const pic = all(d, 'pic')[0]; if (pic && kid(pic, 'spPr') && ctx.img(attr(all(pic, 'blip')[0], 'embed'))) { h += picture(pic, ctx, g); continue; }
            h += `<div class="ofv-sh" style="${place(b)}"><span class="ofv-no">${/chart/.test(attr(d, 'uri') || '') ? 'Chart: open in PowerPoint to see it' : 'This object can only be seen in PowerPoint'}</span></div>`;
          }
        }
        return h;
      }
      const base = { x: 0, y: 0, sx: 1, sy: 1 }, inner = p => [...at(p?.node, 'cSld', 'spTree')?.children || []].filter(c => !/^(nvGrpSpPr|grpSpPr)$/.test(c.localName)); let bg = '#ffffff';
      for (const p of [slide, layout, master]) { const q = at(p?.node, 'cSld', 'bg'); if (!q) continue; const ctx = ctxOf(p), pr = kid(q, 'bgPr'), t = themed(kid(q, 'bgRef'), 'bgFillStyleLst', ctx), c = pr ? cssFill(fillOf(pr), ctx) : t ? cssFill(t.f, t.ctx) || colour(kid(q, 'bgRef'), ctx) : ''; if (c) { bg = c; break; } }
      const showL = attr(slide.node, 'showMasterSp') !== '0', showM = showL && attr(layout?.node, 'showMasterSp') !== '0';
      const h = (master && showM ? await tree(inner(master), master, base, false) : '') + (layout && showL ? await tree(inner(layout), layout, base, false) : '') + await tree(inner(slide), slide, base, true);
      out.push(`<section class="ofv-slide" aria-label="Slide ${i + 1} of ${list.length}" style="--r:${r2(W / H * 100) / 100}"><span class="ofv-n">${i + 1} / ${list.length}${attr(slide.node, 'show') === '0' ? ' · hidden slide' : ''}</span><div class="ofv-c" data-part="${esc(path)}" style="background:${esc(bg)};aspect-ratio:${r2(W)}/${r2(H)}">${h}</div></section>`);
    }
    return { html: `<div class="ofv-deck">${out.join('') || '<p class="mut">This file has no slides.</p>'}</div>`, urls, count: out.length };
  }

  /* ---------- editing ----------
     A paragraph is a list of pieces: text, or one-character marks for things that are not text. */
  const ATOM = '\ufffc';
  function pieces(p, kind) {
    const out = []; if (kind === 'pptx') { for (const r of p.children) switch (r.localName) { case 'r': { const t = kid(r, 't'); if (t) out.push({ n: t, t: t.textContent, run: r }); break; } case 'br': out.push({ n: r, t: '\n' }); break; case 'fld': case 'AlternateContent': case 'm': out.push({ n: r, t: ATOM, keep: true }); } return out; }
    let field = 0; const go = n => { for (const x of n.children) switch (x.localName) {
      case 'r': for (const c of x.children) switch (c.localName) { case 'fldChar': { const k = attr(c, 'fldCharType'); field = k === 'begin' ? 1 : k === 'separate' ? 2 : 0; break; } case 't': if (field !== 1) out.push({ n: c, t: c.textContent, run: x }); break; case 'tab': if (field !== 1) out.push({ n: c, t: '\t' }); break; case 'br': case 'cr': if (field !== 1) out.push({ n: c, t: attr(c, 'type') === 'page' ? ATOM : '\n', keep: attr(c, 'type') === 'page' }); break; case 'noBreakHyphen': case 'sym': case 'drawing': case 'pict': case 'object': case 'AlternateContent': if (field !== 1) out.push({ n: c, t: ATOM, keep: true }); } break;
      case 'hyperlink': case 'ins': case 'smartTag': case 'moveTo': case 'fldSimple': go(x); break; case 'sdt': go(kid(x, 'sdtContent') || x); break; case 'oMath': case 'oMathPara': out.push({ n: x, t: ATOM, keep: true }); } }; go(p); return out;
  }
  function typed(el) { // the same list read back from the page
    let s = ''; const go = n => { for (const c of n.childNodes) { if (c.nodeType === 3) s += c.data; else if (c.nodeType === 1) { if (c.classList.contains('wd-mark')) continue; if (c.tagName === 'BR') s += '\n'; else if (c.classList.contains('wd-tab')) s += '\t'; else if (c.tagName === 'IMG' || c.classList.contains('wd-break') || c.classList.contains('wd-box') || c.classList.contains('wd-nopic') || c.getAttribute('contenteditable') === 'false') s += ATOM; else go(c); } } }; go(el); return s;
  }
  const clean = s => s.replace(/\u00a0/g, ' '), paras = (doc, kind) => all(doc, 'p').filter(p => p.namespaceURI?.includes(kind === 'pptx' ? 'drawingml' : 'wordprocessingml'));
  const partsOf = (el, kind) => kind === 'pptx' ? [...el.querySelectorAll('.ofv-c')].map(c => [c, c.dataset.part]) : [[el, 'word/document.xml']];
  function newRun(p, kind, t) {
    const d = p.ownerDocument, ns = p.namespaceURI, pre = p.prefix ? p.prefix + ':' : '', mk = n => d.createElementNS(ns, pre + n), r = mk('r'), last = [...p.children].filter(x => x.localName === 'r').at(-1), src = kid(last, 'rPr') || (kind === 'pptx' ? kid(p, 'endParaRPr') : at(p, 'pPr', 'rPr')), tn = mk('t');
    if (src) { const q = mk('rPr'); for (const a of [...src.attributes]) q.setAttributeNS(a.namespaceURI, a.name, a.value); for (const c of [...src.children]) if (!/^(ins|del|moveFrom|moveTo|rPrChange)$/.test(c.localName)) q.append(c.cloneNode(true)); r.append(q); }
    tn.textContent = t; if (kind !== 'pptx') tn.setAttribute('xml:space', 'preserve'); r.append(tn); const end = kind === 'pptx' && kid(p, 'endParaRPr'); end ? end.before(r) : p.append(r);
  }
  function setText(p, kind, next) { // change only the part that is different, so bold and colours stay
    const list = pieces(p, kind), old = list.map(x => x.t).join(''); next = clean(next); if (clean(old) === next) return false;
    const o = clean(old); let a = 0, z = 0; while (a < o.length && a < next.length && o[a] === next[a]) a++; while (z < o.length - a && z < next.length - a && o[o.length - 1 - z] === next[next.length - 1 - z]) z++;
    let mid = next.slice(a, next.length - z).split(ATOM).join('').replace(/[\n\t]/g, ' '); const end = o.length - z; let pos = 0, put = null;
    for (const x of list) { const s = pos, e = pos + x.t.length; pos = e; if (x.run && s <= a && a <= e && (!put || s < a || !put.x.t)) put = { x, at: a - s }; x.s = s; x.e = e; }
    for (const x of list) { const f = Math.max(a, x.s), t = Math.min(end, x.e), hit = f < t, here = put?.x === x; if (!hit && !here) continue; if (!x.run) { if (hit && !x.keep) x.n.remove(); continue; }
      x.n.textContent = x.t.slice(0, hit ? f - x.s : put.at) + (here ? mid : '') + x.t.slice(hit ? t - x.s : put.at); if (kind !== 'pptx') x.n.setAttribute('xml:space', 'preserve'); }
    if (!put && mid) newRun(p, kind, mid); return true;
  }

  function startEdit(el, kind, docs, onChange) {
    let n = 0;
    for (const [box, path] of partsOf(el, kind)) { const list = docs[path] ? paras(docs[path], kind) : []; for (const q of box.querySelectorAll('[data-p]')) { const p = list[+q.dataset.p]; if (!p) continue; const was = pieces(p, kind).map(x => x.t).join(''), now = typed(q); if (clean(now) !== clean(was) && !(was === '' && now === '\n')) continue; // not a plain match: leave it read-only
      if (was === '') q.innerHTML = ''; q.dataset.was = clean(was); q.contentEditable = 'plaintext-only'; if (q.contentEditable !== 'plaintext-only') q.contentEditable = 'true'; q.spellcheck = true; n++; } }
    el.querySelectorAll('.wd-mark').forEach(x => { x.contentEditable = 'false'; }); // typing next to a bullet must not land inside it
    el.classList.add('ofv-edit'); const para = e => e.target.closest?.('[data-p][contenteditable]:not([contenteditable=false]),[data-new]'), changed = () => onChange?.();
    const caret = (q, node, off) => { q.focus(); const r = document.createRange(); node ? r.setStart(node, off) : r.selectNodeContents(q); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
    const atStart = q => { const s = getSelection(); if (!s.isCollapsed || !s.rangeCount) return false; const r = document.createRange(); r.selectNodeContents(q); r.setEnd(s.anchorNode, s.anchorOffset); const c = r.cloneContents(); c.querySelectorAll?.('.wd-mark').forEach(x => x.remove()); return !c.textContent && !c.querySelector?.('br,img'); };
    el.addEventListener('click', e => { if (e.target.closest('a') && para(e)) e.preventDefault(); });
    el.addEventListener('input', changed);
    el.addEventListener('paste', e => { if (!para(e)) return; e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData?.getData('text/plain') || '').replace(/\s*[\r\n]+\s*/g, ' ')); });
    el.addEventListener('keydown', e => { const q = para(e); if (!q || e.isComposing) return;
      if (e.key === 'Tab') return;
      if (e.key === 'Enter') { e.preventDefault(); if (e.ctrlKey || e.metaKey) return; const s = getSelection(); if (!s.rangeCount) return; const r = s.getRangeAt(0); r.deleteContents(); r.setEnd(q, q.childNodes.length); const rest = r.extractContents(), w = q.cloneNode(false); delete w.dataset.p; delete w.dataset.was; w.dataset.new = '1'; const mark = q.querySelector('.wd-mark'); w.append(rest); if (mark) w.prepend(mark.cloneNode(true)); q.after(w); caret(w, mark ? w : null, mark ? 1 : 0); changed(); }
      else if (e.key === 'Backspace' && atStart(q)) { const b = q.previousElementSibling; if (!b?.isContentEditable || !b.matches('[data-p],[data-new]') || b.hidden) return; if (!q.dataset.new && typed(q).trim()) return; e.preventDefault(); const at0 = b.childNodes.length; q.querySelector('.wd-mark')?.remove(); while (q.firstChild) b.append(q.firstChild); if (q.dataset.new) q.remove(); else { q.dataset.gone = '1'; q.dataset.part = q.closest('.ofv-c')?.dataset.part || ''; q.hidden = true; el.append(q); } caret(b, b, at0); changed(); } });
    return n;
  }
  async function readParts(el, kind, zip) { const out = {}; for (const [, path] of partsOf(el, kind)) { const f = zip.file(path); if (f) out[path] = parse(await f.async('text')).documentElement; } return out; }
  async function saveEdit(el, kind, zip) {
    let n = 0; const docs = await readParts(el, kind, zip), gone = [...el.querySelectorAll('[data-gone]')];
    for (const [box, path] of partsOf(el, kind)) { const doc = docs[path]; if (!doc) continue; const list = paras(doc, kind); let hit = 0;
      for (const q of box.querySelectorAll('[data-was]')) { if (q.dataset.gone) continue; const p = list[+q.dataset.p]; if (!p) continue; if (pieces(p, kind).map(x => clean(x.t)).join('') !== q.dataset.was) throw new Error('The file changed on your computer. Press Read, then Edit, and try again.');
        const adds = []; for (let x = q.nextElementSibling; x?.dataset.new; x = x.nextElementSibling) adds.push(x);
        const text = typed(q), shells = adds.map(() => p.cloneNode(true)); if (text !== '\n' || q.dataset.was) hit += setText(p, kind, text === '\n' ? '' : text);
        let last = p; adds.forEach((x, i) => { const w = shells[i], rp = [...w.children].filter(c => c.localName === 'r').at(-1); for (const c of [...w.children]) if (!/^(pPr|endParaRPr)$/.test(c.localName)) c.remove(); if (kind === 'docx') { for (const a of [...w.attributes]) if (/paraId|textId/.test(a.localName)) w.removeAttributeNode(a); kid(kid(w, 'pPr'), 'sectPr')?.remove(); }
          const t = clean(typed(x)).split(ATOM).join('').replace(/[\n\t]/g, ' '); if (t) { if (rp) { const c = rp.cloneNode(false), pr = kid(rp, 'rPr'); if (pr) c.append(pr.cloneNode(true)); const tn = w.ownerDocument.createElementNS(w.namespaceURI, (w.prefix ? w.prefix + ':' : '') + 't'); tn.textContent = t; if (kind === 'docx') tn.setAttribute('xml:space', 'preserve'); c.append(tn); const e = kid(w, 'endParaRPr'); e ? e.before(c) : w.append(c); } else newRun(w, kind, t); }
          last.after(w); last = w; hit++; }); }
      for (const q of gone) if (kind === 'docx' || q.dataset.part === path) { const p = list[+q.dataset.p]; if (p?.parentNode && kids(p.parentNode, 'p').length > 1) { p.remove(); hit++; } }
      if (hit) { zip.file(path, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new XMLSerializer().serializeToString(doc)); n += hit; } }
    return { changes: n, blob: n ? await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: kind === 'pptx' ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) : null };
  }
  root.OFFICE = { slidesHTML, startEdit, readParts, saveEdit, setText, pieces };
})(typeof window !== 'undefined' ? window : globalThis);
