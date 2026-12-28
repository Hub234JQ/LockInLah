/* Revi research board: "research <topic>" fills the screen with cards, one by one:
   an AI overview, Wikipedia summaries with pictures, key numbers, two charts of real reading interest
   (Wikipedia page views), and YouTube clips. Tidy sorts the cards, Clear view closes the board.
   Free sources only: Wikipedia, Wikimedia page views, and LockInLah's own YouTube search Worker. Own code. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WANT = /^(?:(?:please |can you |could you )?(?:research|do (?:some |a )?research (?:on|about|into)|deep dive (?:into|on)|look into|find out (?:all )?about|investigate|study up on)\s+)(.{2,80}?)(?:\s+for me)?[?.!]*$/i;
  const wants = q => { const m = String(q || '').trim().match(WANT); return m ? m[1].replace(/^(?:the|a|an)\s+/i, '').trim() : null; };
  const WORKER = () => window.mgProxy?.() || 'https://lockinlah-manga.qiqi-kjqkjq.workers.dev';
  const get = async (url, ms = 9000) => { const r = await fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const ymd = d => d.toISOString().slice(0, 10).replace(/-/g, '');
  const k = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'm' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(n);
  let R = null; // the board now open

  function css() {
    if (document.getElementById('rr-css')) return;
    const s = document.createElement('style'); s.id = 'rr-css';
    s.textContent = `
.rrb{position:absolute;z-index:5;inset:68px 14px 14px;display:flex;flex-direction:column;gap:8px;font:13px/1.45 system-ui,sans-serif;color:#dff4ff;animation:rrb-in .25s ease}
.rrb-top{display:flex;align-items:center;gap:8px;font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;color:#9fdcf5}
.rrb-top b{color:#fff;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rrb-top button{font:inherit;letter-spacing:inherit;color:#e8f8ff;background:#000a;border:1px solid #ffffff66;border-radius:3px;padding:7px 10px;min-height:32px;cursor:pointer}.rrb-top button:hover{border-color:#7be7ff;color:#fff}
.rrb-grid{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));grid-auto-rows:8px;gap:0 12px;align-content:start;padding:2px 2px 8px;scrollbar-width:thin}
.rrb.tidy .rrb-grid{display:block;columns:4 240px;column-gap:12px}
.rrc{grid-row:span var(--h,20);margin-bottom:12px;position:relative;border:1px solid #7be7ff55;border-radius:6px;background:linear-gradient(180deg,#071c2ecc,#04101ccc);box-shadow:0 0 0 1px #00000080,0 0 18px #1aa7ff14 inset;padding:11px 12px 12px;overflow:hidden;animation:rrc-in .35s cubic-bezier(.2,.8,.2,1) both}
.rrb.tidy .rrc{display:block;break-inside:avoid;margin:0 0 12px;animation:none}
.rrc::before{content:"";position:absolute;inset:0;border:1px solid transparent;border-image:linear-gradient(135deg,#7be7ff,transparent 30%,transparent 70%,#7be7ff) 1;pointer-events:none;opacity:.6}
.rrc h4{margin:0 0 6px;font:800 13.5px/1.25 system-ui,sans-serif;text-transform:uppercase;letter-spacing:.02em;color:#fff}
.rrc small,.rrc .rrk{display:block;font:600 9.5px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:#7fc8e6;margin-bottom:6px}
.rrc p{margin:0;color:#cfe9f5}.rrc ul{margin:0;padding-left:18px}.rrc li{margin:3px 0}
.rrc a{color:#8fe6ff}
.rrc img{display:block;width:100%;max-height:200px;object-fit:cover;border-radius:3px;margin:-2px 0 8px;background:#0a2234}
.rrc.fig .rrn{font:900 40px/1 system-ui,sans-serif;color:#fff;text-shadow:0 0 18px #3fd4ff66;margin:4px 0 6px}
.rrc .rrbar{height:6px;border-radius:2px;background:#ffffff18;overflow:hidden;margin:8px 0 6px}.rrc .rrbar i{display:block;height:100%;width:var(--p,4%);background:linear-gradient(90deg,#7be7ff,#fff);transition:width .4s ease}
.rrc .rrchart{display:flex;align-items:flex-end;gap:6px;height:110px;margin:6px 0 4px;border-bottom:1px solid #ffffff33;padding-bottom:2px}
.rrc .rrchart span{flex:1;min-width:6px;background:#e8f8ff;border-radius:2px 2px 0 0;height:var(--v);position:relative}.rrc .rrchart span:hover{background:#7be7ff}
.rrc .rrchart.thin{gap:1px}.rrc .rrchart.thin span{border-radius:0}
.rrc .rrlab{display:flex;gap:6px;font:9px/1.2 ui-monospace,monospace;color:#8fb6c8}.rrc .rrlab span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}
.rrc .rrvid{position:relative;display:block;width:100%;aspect-ratio:16/9;border:0;padding:0;border-radius:3px;overflow:hidden;cursor:pointer;background:#000}.rrc .rrvid img{margin:0;max-height:none;height:100%}.rrc .rrvid::after{content:"▶";position:absolute;inset:0;display:grid;place-items:center;font-size:30px;color:#fff;text-shadow:0 0 12px #000}
.rrc iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:3px;display:block}
.rrc .rrwait{height:10px;border-radius:2px;background:linear-gradient(90deg,#ffffff10,#ffffff26,#ffffff10);background-size:200% 100%;animation:rr-sh 1.2s linear infinite;margin:6px 0}
#noe.rrb-on :is(.noe-words,.noe-ideas,.noe-modes,.noe-stat,.rfl,.noe-hud,.noe-picture,.noe-progress){visibility:hidden}
#noe.rrb-on .rring{left:calc(100% - 58px)!important;top:calc(100% - 52px)!important;width:84px!important;z-index:6;transition:left .5s ease,top .5s ease,width .5s ease}
#noe.rrb-on .noe-foot{z-index:6}
@keyframes rrb-in{from{opacity:0}}@keyframes rrc-in{from{opacity:0;transform:translateY(10px) scale(.97)}}@keyframes rr-sh{to{background-position:-200% 0}}
@media(max-width:700px){.rrb{inset:60px 8px 8px}.rrb-grid{grid-template-columns:minmax(0,1fr)}#noe.rrb-on .rring{display:none}}
@media(prefers-reduced-motion:reduce){.rrb,.rrc{animation:none}}`;
    document.head.append(s);
  }
  const fit = card => { const g = card.closest('.rrb-grid'); if (!g || card.closest('.rrb.tidy')) return; card.style.setProperty('--h', Math.ceil((card.scrollHeight + 12) / 8)); };
  function add(html, cls = '') {
    if (!R?.grid?.isConnected) return null;
    const c = document.createElement('article'); c.className = 'rrc ' + cls; c.innerHTML = html; R.grid.append(c);
    c.querySelectorAll('img').forEach(i => i.addEventListener('load', () => fit(c), { once: true }));
    requestAnimationFrame(() => fit(c)); return c;
  }
  const progress = () => { const p = R?.prog; if (!p) return; p.querySelector('.rrbar i').style.setProperty('--p', Math.round(R.done / R.steps * 100) + '%'); p.querySelector('.rr-blocks').textContent = R.blocks + ' blocks'; p.querySelector('.rr-src').textContent = R.src.size + ' sources'; p.querySelector('.rr-say').textContent = R.say; fit(p); };
  const step = say => { if (!R) return; R.done++; if (say) R.say = say; progress(); };

  /* between the top bar and the message box, whatever their height */
  function place() {
    const el = R?.el || $('#noe .rrb'), root = el?.parentElement; if (!el || !root) return;
    const rr = root.getBoundingClientRect(), top = root.querySelector('.noe-top')?.getBoundingClientRect(), bar = root.querySelector('.noe-bar')?.getBoundingClientRect();
    if (top) el.style.top = Math.round(top.bottom - rr.top + 6) + 'px';
    if (bar && bar.height) el.style.bottom = Math.round(rr.bottom - bar.top + 8) + 'px';
  }
  addEventListener('resize', () => place());
  function close() { const root = $('#noe'); R?.el?.remove(); R = null; root?.classList.remove('rrb-on'); }
  function tidy() {
    if (!R) return; const order = ['over', 'fig', 'wiki', 'chart', 'vid'];
    const cards = [...R.grid.children]; cards.sort((a, b) => order.findIndex(o => a.classList.contains(o)) - order.findIndex(o => b.classList.contains(o)));
    R.el.classList.toggle('tidy'); cards.forEach(c => R.grid.append(c)); if (!R.el.classList.contains('tidy')) cards.forEach(fit);
    R.el.querySelector('[data-rr=tidy]').textContent = R.el.classList.contains('tidy') ? 'Spread' : 'Tidy';
  }

  /* numbers worth a big card: "about 20 million", "35%", "1,200 km" */
  function numbers(text) {
    const out = [], re = /(?:about |around |over |more than |nearly |approximately |some )?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(million|billion|thousand|%|per cent|percent|km|kilometres|kilometers|metres|meters|kg|tonnes|years|people|species|users|°C)\b/gi;
    for (const s of String(text).split(/(?<=[.!?])\s+/)) {
      let m; re.lastIndex = 0; while ((m = re.exec(s)) && out.length < 6) {
        const n = m[1], u = m[2].toLowerCase(); if (/^(1[5-9]|20)\d\d$/.test(n.replace(/,/g, '')) && u === 'years') continue;
        out.push({ big: (u === 'million' ? n + 'm' : u === 'billion' ? n + 'bn' : u === 'thousand' ? n + 'k' : /%|per ?cent/.test(u) ? n + '%' : n + ' ' + u), line: s.trim().slice(0, 170) });
      }
    }
    return out;
  }
  async function views(titles) {
    const end = new Date(Date.now() - 864e5), start = new Date(end - 29 * 864e5);
    return Promise.all(titles.map(async t => {
      try { const d = await get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia.org/all-access/user/${encodeURIComponent(t.replace(/ /g, '_'))}/daily/${ymd(start)}/${ymd(end)}`, 8000); const days = (d.items || []).map(i => i.views); return { t, days, sum: days.reduce((a, b) => a + b, 0) }; }
      catch { return { t, days: [], sum: 0 }; }
    }));
  }

  /* opts: { root, ask(messages,{onText,signal}), ready(), say(text) } */
  async function run(topic, opts = {}) {
    css(); close(); const root = opts.root || $('#noe'); if (!root) return null;
    const el = document.createElement('section'); el.className = 'rrb'; el.setAttribute('aria-label', 'Research on ' + topic);
    el.innerHTML = `<div class="rrb-top"><span>Research //</span><b>${esc(topic)}</b><button type="button" data-rr="tidy">Tidy</button><button type="button" data-rr="close">Clear view</button></div><div class="rrb-grid" aria-live="polite"></div>`;
    root.append(el); root.classList.add('rrb-on'); place();
    const ctl = new AbortController();
    R = { el, grid: $('.rrb-grid', el), done: 0, steps: 6, blocks: 0, src: new Set(), say: 'Starting research agent', ctl, topic };
    el.addEventListener('click', e => { const b = e.target.closest('[data-rr]'); if (b?.dataset.rr === 'close') { ctl.abort(); close(); } else if (b?.dataset.rr === 'tidy') tidy(); const v = e.target.closest('.rrvid'); if (v) v.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.dataset.id)}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="${esc(v.dataset.t)}"></iframe>`; });
    R.prog = add(`<small>Research // ${esc(topic.slice(0, 30))}</small><h4>${esc(topic)}</h4><span class="rrk rr-say">Starting research agent</span><div class="rrbar"><i></i></div><span class="rrk" style="display:flex;justify-content:space-between"><span class="rr-blocks">0 blocks</span><span class="rr-src">0 sources</span></span>`, 'prog');
    const mine = R, live = () => R === mine && !ctl.signal.aborted;

    // 1. find pages
    let pages = [];
    try { const s = await get(`https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(topic)}&limit=6`); const person = /\b(?:born \d{4}|\(born|actor|actress|singer|rapper|footballer|cricketer|politician|album|song|single by|film|band|television series)\b/i, aboutPeople = person.test(topic); pages = (s.pages || []).filter(p => !/disambiguation/i.test(p.description || '') && (aboutPeople || !person.test(p.description || ''))).slice(0, 5); } catch {}
    if (!live()) return null; step(pages.length ? 'Reading ' + pages.length + ' articles' : 'No articles found');
    // 2. summaries
    const sums = (await Promise.all(pages.slice(0, 4).map(p => get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(p.key)}`).catch(() => null)))).filter(s => s?.extract && s.type !== 'disambiguation' && !/\(disambiguation\)/i.test(s.title));
    if (!live()) return null;
    const overview = add(`<small>Overview</small><h4>${esc(topic)}</h4><div class="rr-ov">${opts.ready?.() ? '<div class="rrwait"></div><div class="rrwait" style="width:80%"></div><div class="rrwait" style="width:60%"></div>' : `<p>${esc(sums[0]?.extract || 'Nothing found on Wikipedia for this.')}</p>`}</div>`, 'over');
    R.blocks++;
    sums.forEach((s, i) => {
      R.src.add(s.content_urls?.desktop?.page || s.title); R.blocks++;
      add(`${s.thumbnail?.source ? `<img src="${esc((s.originalimage?.width || 0) < 1400 && s.originalimage?.source ? s.originalimage.source : s.thumbnail.source)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<small>Wikipedia // ${esc(s.description || 'article')}</small><h4>${esc(s.title)}</h4><p>${esc(s.extract.slice(0, i ? 260 : 420))}${s.extract.length > (i ? 260 : 420) ? '…' : ''}</p><p style="margin-top:6px"><a href="${esc(s.content_urls?.desktop?.page || '#')}" target="_blank" rel="noopener noreferrer">Read on Wikipedia</a></p>`, 'wiki');
    });
    step('Collecting key numbers');
    // 3. key numbers
    const nums = numbers(sums.map(s => s.extract).join(' ')).filter((n, i, a) => a.findIndex(x => x.line === n.line) === i).slice(0, 2);
    nums.forEach(n => { R.blocks++; add(`<small>Figure // ${esc(topic.slice(0, 24))}</small><div class="rrn">≈${esc(n.big)}</div><p>${esc(n.line)}</p>`, 'fig'); });
    step('Charting reading interest');
    // 4. charts from page views
    const pv = sums.length ? await views(sums.map(s => s.title)) : [];
    if (!live()) return null;
    const max = Math.max(1, ...pv.map(p => p.sum));
    if (pv.some(p => p.sum)) {
      R.blocks++; R.src.add('wikimedia pageviews');
      add(`<small>Chart // last 30 days</small><h4>Which part people read most</h4><div class="rrchart">${pv.map(p => `<span style="--v:${Math.max(3, p.sum / max * 100)}%" title="${esc(p.t)}: ${p.sum.toLocaleString()} views"></span>`).join('')}</div><div class="rrlab">${pv.map(p => `<span>${esc(p.t)}</span>`).join('')}</div><p style="margin-top:6px">${esc(pv[0].t)}: ${k(pv[0].sum)} views in 30 days.</p>`, 'chart');
      const d = pv[0].days, dm = Math.max(1, ...d);
      if (d.length > 5) { R.blocks++; add(`<small>Chart // daily views</small><h4>Interest in ${esc(pv[0].t)}, day by day</h4><div class="rrchart thin">${d.map(v => `<span style="--v:${Math.max(2, v / dm * 100)}%" title="${v.toLocaleString()}"></span>`).join('')}</div><p>Busiest day: ${k(dm)} views. Quietest: ${k(Math.min(...d))}.</p>`, 'chart'); }
    }
    step('Finding videos');
    // 5. videos (the app's own YouTube search Worker)
    try {
      const l = await get(WORKER() + '/?yt=' + encodeURIComponent(topic + ' explained'), 12000);
      const vids = (Array.isArray(l) ? l : []).filter(x => /^[\w-]{11}$/.test(x.id)).slice(0, 2);
      if (live()) vids.forEach(v => { R.blocks++; R.src.add('youtube'); add(`<button type="button" class="rrvid" data-id="${esc(v.id)}" data-t="${esc(v.title || '')}" aria-label="Play ${esc(v.title || 'video')}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy"></button><small style="margin-top:8px">Video // ${esc(v.ch || 'YouTube')}</small><h4>${esc(String(v.title || '').slice(0, 90))}</h4>`, 'vid'); });
    } catch {}
    if (!live()) return null;
    step('Writing the overview');
    // 6. AI overview from what was found (only facts from these pages)
    let said = sums[0]?.extract?.split(/(?<=[.!?])\s+/)[0] || `I couldn't find much about ${topic}.`;
    if (opts.ready?.() && sums.length && opts.ask) {
      const box = $('.rr-ov', overview), ctx = sums.map(s => `${s.title}: ${s.extract}`).join('\n\n').slice(0, 5000);
      try {
        const r = await opts.ask([{ role: 'user', content: `Using ONLY these notes, give 4 short bullet points (each under 18 words) that explain ${topic} to a polytechnic student. Plain words. Start each with "- ".\n\n${ctx}` }], { signal: ctl.signal, onText: t => { if (live() && t?.text) { box.innerHTML = '<ul>' + t.text.split(/\n+/).map(l => l.replace(/^[-*•\d.)\s]+/, '').trim()).filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('') + '</ul>'; fit(overview); } } });
        const lines = String(r?.text || '').split(/\n+/).map(l => l.replace(/^[-*•\d.)\s]+/, '').trim()).filter(Boolean);
        if (live() && lines.length) { box.innerHTML = '<ul>' + lines.map(l => `<li>${esc(l)}</li>`).join('') + '</ul>'; fit(overview); said = lines[0]; }
      } catch { if (live()) { box.innerHTML = `<p>${esc(sums[0].extract)}</p>`; fit(overview); } }
    }
    if (!live()) return null;
    R.say = 'Done'; R.done = R.steps; progress();
    return { topic, found: sums.length, said: sums.length ? `Here's what I found on ${topic}. ${said}` : said };
  }
  window.reviResearch = { wants, run, close, isOpen: () => !!R };
})();
