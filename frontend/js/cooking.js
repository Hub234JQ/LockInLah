/* LockInLah - Cooking Guide: paste a cooking video link (or the recipe text) and get the ingredients to prepare
   and step-by-step instructions with tick boxes. Gemini watches public YouTube videos with the student's own key;
   pasted text goes to the AI in use, or is split up on this device when there is no AI. Recipes stay on this device. */
(function () {
  const KEY = 'rq-cooking', esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  let list = read(), open = null, busy = '', err = '', link = '', paste = '', timers = {};
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 60))); } catch { err = 'This device is out of space, so the recipe was not saved.'; } };
  const ytId = u => (String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/|live\/)([\w-]{11})/) || [])[1] || '';
  const back = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  const PROMPT = `You turn a cooking video or recipe into a simple cooking guide for a student.
Return JSON only, in this shape:
{"title":"dish name","servings":"e.g. 2 people or empty","time":"total time e.g. 30 min or empty",
 "ingredients":[{"item":"chicken thigh","amount":"500 g","note":"cut into cubes, or empty"}],
 "prep":["things to get ready before cooking, e.g. chop the onion"],
 "steps":[{"text":"one clear action in plain words","minutes":0}],
 "tips":["short useful tip"]}
Rules: use only what the video or text shows or says; keep the cook's amounts and temperatures; if an amount is not given write "to taste" or leave it empty;
one action per step, in order, short everyday words; "minutes" is how long that step's cooking or waiting takes (0 if none);
if it is not a recipe, return {"error":"why"}.`;

  function parseText(t) { // no AI: split pasted text into ingredients and steps
    const lines = t.split(/\r?\n/).map(l => l.replace(/^\s*[-*•·▢☐□]\s*/, '').trim()).filter(Boolean);
    const ing = [], steps = []; let mode = '', title = '';
    const head = /^(ingredients?|you('| wi)ll need|shopping list|method|steps?|instructions?|directions?|how to make)\b/i;
    if (lines[0] && lines[0].length < 60 && !/[.!?]$/.test(lines[0]) && !head.test(lines[0]) && !/^\d/.test(lines[0])) title = lines.shift();
    for (const l of lines) {
      if (/^(ingredients?|you('| wi)ll need|shopping list)\b/i.test(l)) { mode = 'i'; continue; }
      if (/^(method|steps?|instructions?|directions?|how to make)\b/i.test(l)) { mode = 's'; continue; }
      const qty = /^(\d+[\d/.,]*|½|¼|¾|a |an |one |two |three |some |pinch|dash)\s*/i.test(l) && l.length < 80;
      if (mode === 'i' || (!mode && qty)) ing.push({ item: l, amount: '', note: '' });
      else steps.push({ text: l.replace(/^(step\s*)?\d+[.):]\s*/i, ''), minutes: +((l.match(/(\d+)\s*(?:min|minutes)/i) || [])[1] || 0) });
    }
    return { title: title || 'My recipe', ingredients: ing, steps, prep: [], tips: [] };
  }
  function clean(r, src) {
    const str = v => String(v ?? '').trim().slice(0, 300);
    return {
      id: Date.now().toString(36), at: Date.now(), src, vid: ytId(src),
      title: str(r.title) || 'My recipe', servings: str(r.servings), time: str(r.time),
      ingredients: (r.ingredients || []).slice(0, 60).map(x => typeof x === 'string' ? { item: str(x), amount: '', note: '' } : { item: str(x.item), amount: str(x.amount), note: str(x.note) }).filter(x => x.item),
      prep: (r.prep || []).slice(0, 20).map(str).filter(Boolean),
      steps: (r.steps || []).slice(0, 60).map(x => typeof x === 'string' ? { text: str(x), minutes: 0 } : { text: str(x.text), minutes: Math.max(0, Math.min(600, +x.minutes || 0)) }).filter(x => x.text),
      tips: (r.tips || []).slice(0, 8).map(str).filter(Boolean), done: {}
    };
  }
  /* the video's public page as text (title, description, chapters) through the free Jina Reader, for an AI that cannot watch videos such as LM Studio */
  async function pageText(id) {
    const r = await fetch('https://r.jina.ai/https://www.youtube.com/watch?v=' + id, { signal: AbortSignal.timeout(30000), credentials: 'omit' });
    if (!r.ok) throw Error('page');
    const t = (await r.text()).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\n{3,}/g, '\n\n');
    const title = (t.match(/^Title:\s*(.+)$/m) || [])[1] || '';
    return ('Video title: ' + title.replace(/\s*-\s*YouTube\s*$/, '') + '\n\n' + t.slice(-9000)).trim();
  }
  async function make() {
    const id = ytId(link), text = paste.trim(), B = window.aiBridge; err = '';
    if (!id && !text) { err = 'Paste a YouTube link or the recipe text first.'; return draw(); }
    busy = id ? 'Watching the video… this can take up to a minute.' : 'Reading the recipe…'; draw();
    let r = null;
    try {
      const local = B.aiNow?.() === 'lmstudio';
      if (id && local) {
        busy = 'Reading the video page with LM Studio…'; draw();
        let page = '';
        try { page = await pageText(id); } catch { if (!text) throw Error('Could not open the video page. Paste the recipe text (from the description or captions) in the box below.'); }
        if (page) r = await B.fileAsk(PROMPT + '\nThis is the text of the video page: the title, the description, the chapters and some viewer comments. Use the title, description and chapters, and ignore the comments. If it has no recipe, give your best simple guide for the dish in the title.\n' + page + (text ? '\nExtra notes from the student:\n' + text.slice(0, 3000) : ''));
      } else if (id) {
        try { r = await B.videoAsk(PROMPT + (text ? '\nExtra notes from the student:\n' + text.slice(0, 4000) : ''), { media: [{ uri: 'https://www.youtube.com/watch?v=' + id }] }); }
        catch (e) {
          if (!text) throw e.message === 'no-gemini' ? Error('To read a video, add a free Gemini key in Settings → AI. Or paste the recipe text (from the video description or captions) in the box below.') : e;
        }
      }
      if (!r && text) {
        try { r = await B.fileAsk(PROMPT + '\nRecipe text:\n' + text.slice(0, 15000)); } catch { r = parseText(text); }
      }
      if (r?.error) throw Error('This does not look like a recipe: ' + String(r.error).slice(0, 120));
      const g = clean(r || {}, id ? 'https://www.youtube.com/watch?v=' + id : '');
      if (!g.steps.length && !g.ingredients.length) throw Error('No ingredients or steps were found. Try pasting the recipe text.');
      list.unshift(g); keep(); open = g.id; link = ''; paste = '';
    } catch (e) { err = e?.detail || e?.message || 'Something went wrong. Try again.'; }
    busy = ''; draw();
  }
  const cur = () => list.find(r => r.id === open);
  function timerTick() {
    let any = false;
    for (const k of Object.keys(timers)) {
      const left = Math.max(0, Math.round((timers[k] - Date.now()) / 1000)), el = document.querySelector(`[data-ck-timer="${k}"]`);
      if (el) el.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Done!';
      if (!left) { delete timers[k]; try { navigator.vibrate?.([300, 150, 300]); new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=').play().catch(() => {}); } catch {} if (el) el.classList.add('ring'); }
      else any = true;
    }
    if (any) setTimeout(timerTick, 1000);
  }
  function guideHTML(r) {
    const nI = r.ingredients.length, nS = r.steps.length, dI = r.ingredients.filter((_, i) => r.done['i' + i]).length, dS = r.steps.filter((_, i) => r.done['s' + i]).length;
    const box = (k, body) => `<label class="ck-tick${r.done[k] ? ' on' : ''}"><input type="checkbox" data-ck="tick" data-v="${k}"${r.done[k] ? ' checked' : ''}><span>${body}</span></label>`;
    return `<header class="dashboard-head gm-head"><button type="button" class="backbtn" data-ck="list" title="Back to my recipes" aria-label="Back to my recipes">${back}</button><h2>${esc(r.title)}</h2></header>
      <div class="ck-meta">${r.servings ? `<span class="chip">${esc(r.servings)}</span>` : ''}${r.time ? `<span class="chip">${esc(r.time)}</span>` : ''}<span class="chip">${dS} of ${nS} steps done</span></div>
      ${r.vid ? `<details class="ck-vid"><summary>Watch the video</summary><div class="ck-frame"><iframe src="https://www.youtube-nocookie.com/embed/${r.vid}" title="Cooking video" allow="encrypted-media; picture-in-picture; fullscreen" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div></details>` : ''}
      <div class="ck-grid"><section class="card ck-sec"><h3>1. Ingredients to prepare <small>${dI}/${nI}</small></h3>
        ${r.ingredients.map((x, i) => box('i' + i, `<b>${esc(x.amount)}</b> ${esc(x.item)}${x.note ? ` <small>${esc(x.note)}</small>` : ''}`)).join('') || '<p class="mut">No ingredients listed.</p>'}
        ${r.prep.length ? `<h4>Get ready first</h4>${r.prep.map((x, i) => box('p' + i, esc(x))).join('')}` : ''}</section>
      <section class="card ck-sec"><h3>2. Steps <small>${dS}/${nS}</small></h3>
        ${r.steps.map((x, i) => `<div class="ck-step">${box('s' + i, `<em>${i + 1}</em>${esc(x.text)}`)}${x.minutes ? `<button type="button" class="chip ck-tm" data-ck="timer" data-v="${i}"><span data-ck-timer="${r.id}-${i}">${timers[r.id + '-' + i] ? '…' : x.minutes + ' min timer'}</span></button>` : ''}</div>`).join('')}
        ${dS === nS && nS ? '<p class="ck-done">All done. Enjoy your food!</p>' : ''}</section></div>
      ${r.tips.length ? `<section class="card ck-sec"><h3>Tips</h3><ul>${r.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
      <div class="bg-row ck-acts"><button type="button" class="btn alt" data-ck="reset">Untick all</button><button type="button" class="btn alt" data-ck="del">${r.delAsk ? 'Tap again to delete' : 'Delete recipe'}</button></div>`;
  }
  function listHTML() {
    const ai = !!window.aiBridge?.ready?.();
    return `<header class="dashboard-head gm-head"><button type="button" class="backbtn" data-ck="close" title="Back" aria-label="Back">${back}</button><h2>Cooking Guide</h2></header>
      <section class="card ck-new"><label class="ck-lab" for="ck-link">Cooking video link</label>
        <input id="ck-link" type="url" inputmode="url" placeholder="https://www.youtube.com/watch?v=…" value="${esc(link)}" data-ck="link" autocomplete="off">
        <details${paste ? ' open' : ''}><summary>Or paste the recipe text</summary><textarea id="ck-text" rows="5" data-ck="text" placeholder="Paste the video description, captions or any recipe">${esc(paste)}</textarea></details>
        <button type="button" class="btn" data-ck="make"${busy ? ' disabled' : ''}>${busy ? 'Working…' : 'Make my guide'}</button>
        ${busy ? `<p class="mut" role="status">${esc(busy)}</p>` : ''}${err ? `<p class="ck-err" role="alert">${esc(err)}</p>` : ''}
        <p class="mut ck-small">${ai ? 'Video links are read by Gemini with your own key, or by LM Studio from the video title, description and chapters when LM Studio is your AI (Settings → AI). Recipes are saved on this device.' : 'Turn on an AI in Settings → AI to read videos. Without AI, paste the recipe text and it will be split into ingredients and steps.'}</p></section>
      ${list.length ? `<h3 class="ck-h">My recipes</h3><div class="ck-list">${list.map(r => { const n = r.steps.length, d = r.steps.filter((_, i) => r.done['s' + i]).length; return `<button type="button" class="ck-item card" data-ck="open" data-v="${r.id}">${r.vid ? `<img src="https://i.ytimg.com/vi/${r.vid}/mqdefault.jpg" alt="" loading="lazy">` : '<span class="ck-ph">🍳</span>'}<span><b>${esc(r.title)}</b><small>${r.ingredients.length} ingredients · ${d}/${n} steps</small></span></button>`; }).join('')}</div>` : ''}`;
  }
  /* rows of cooking videos that show straight away (like K Sing). Kept on this device for a day */
  const ROWS = [['Quick meals', 'quick easy dinner recipe 15 minutes'], ['Student budget', 'cheap student meals recipe'], ['Asian home cooking', 'easy asian home cooking recipe'], ['Easy desserts', 'easy dessert recipe no oven']], ROW_KEY = 'rq-ck-rows';
  let rows = (() => { try { const o = JSON.parse(localStorage.getItem(ROW_KEY)); return o?.day === new Date().toDateString() ? o.data : null; } catch { return null; } })(), rowsBusy = false;
  async function loadRows() {
    if (rows || rowsBusy) return; rowsBusy = true;
    const base = window.mgProxy?.() || 'https://lockinlah-manga.qiqi-kjqkjq.workers.dev', got = {};
    await Promise.all(ROWS.map(async ([n, q]) => { try { const r = await fetch(base + '/?yt=' + encodeURIComponent(q), { credentials: 'omit', signal: AbortSignal.timeout(12000) }); if (r.ok) { const l = await r.json(); got[n] = (Array.isArray(l) ? l : []).filter(x => /^[\w-]{11}$/.test(x.id)).slice(0, 12).map(x => ({ id: x.id, t: String(x.title || '').slice(0, 110), a: String(x.ch || '').slice(0, 50), s: /^[\d:]+$/.test(x.len || '') ? x.len : '' })); } } catch {} }));
    rowsBusy = false; rows = got;
    if (Object.values(got).some(l => l.length)) try { localStorage.setItem(ROW_KEY, JSON.stringify({ day: new Date().toDateString(), data: got })); } catch {}
    if (!cur()) draw();
  }
  const vcard = v => `<li><button type="button" class="ck-vcard" data-ck="pickvid" data-v="${esc(v.id)}"${busy ? ' disabled' : ''}><span><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">${v.s ? `<i>${esc(v.s)}</i>` : ''}</span><b>${esc(v.t)}</b><small>${esc(v.a)}</small></button></li>`;
  function rowsHTML() {
    if (!rows) { void loadRows(); return ROWS.map(([n]) => `<h3 class="ck-h">${esc(n)}</h3><ul class="ck-row" aria-busy="true">${'<li><span class="ck-wait"></span></li>'.repeat(4)}</ul>`).join(''); }
    return ROWS.filter(([n]) => rows[n]?.length).map(([n]) => `<h3 class="ck-h">${esc(n)}</h3><ul class="ck-row">${rows[n].map(vcard).join('')}</ul>`).join('');
  }
  const CSS = `.ck-page{max-width:1100px}
  .ck-row{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 42px)/4);gap:14px;margin:0 0 6px;padding:0 0 8px;list-style:none;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:thin}.ck-row>li{scroll-snap-align:start;min-width:0}
  .ck-vcard{display:grid;gap:4px;width:100%;padding:0;border:0;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}.ck-vcard span{position:relative;display:block;aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:var(--bg)}
  .ck-vcard img{width:100%;height:100%;object-fit:cover;display:block}.ck-vcard i{position:absolute;right:6px;bottom:6px;padding:1px 6px;border-radius:5px;background:#000c;color:#fff;font-style:normal;font-size:12px}
  .ck-vcard b{font-size:14px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ck-vcard small{color:var(--mut)}.ck-wait{display:block;aspect-ratio:16/9;border-radius:10px;background:var(--bg);opacity:.6}
  @media(max-width:900px){.ck-row{grid-auto-columns:calc((100% - 14px)/2.2)}}@media(max-width:600px){.ck-row{grid-auto-columns:72%;gap:12px}}.ck-new{display:flex;flex-direction:column;gap:10px;padding:14px}.ck-lab{font-weight:700}
  .ck-new input,.ck-new textarea{width:100%;box-sizing:border-box}.ck-new .btn{align-self:flex-start}.ck-err{color:#ef4444;margin:0}.ck-small{font-size:.85em;margin:0}
  .ck-h{margin:18px 0 8px}.ck-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
  .ck-item{display:flex;gap:10px;align-items:center;text-align:left;padding:8px;cursor:pointer;color:var(--ink);border:1px solid var(--line)}
  .ck-item img,.ck-ph{width:96px;height:54px;border-radius:8px;object-fit:cover;flex:none;display:grid;place-items:center;background:var(--bg);font-size:26px}
  .ck-item span{display:flex;flex-direction:column;min-width:0}.ck-item b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ck-item small{color:var(--mut)}
  .ck-meta{display:flex;gap:6px;flex-wrap:wrap;margin:-4px 0 10px}
  .ck-vid{margin-bottom:12px}.ck-vid summary{cursor:pointer;font-weight:700}.ck-frame{position:relative;aspect-ratio:16/9;margin-top:8px;border-radius:12px;overflow:hidden;background:#000}.ck-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
  .ck-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:12px}.ck-sec{padding:12px 14px;margin-bottom:12px}
  .ck-sec h3{margin:0 0 8px;display:flex;justify-content:space-between;align-items:baseline}.ck-sec h3 small{color:var(--mut);font-weight:600}.ck-sec h4{margin:12px 0 6px}
  .ck-tick{display:flex;gap:10px;align-items:flex-start;padding:8px 4px;border-bottom:1px solid var(--line);cursor:pointer;line-height:1.35}
  .ck-tick input{width:20px;height:20px;flex:none;margin:1px 0 0;accent-color:#22c55e;cursor:pointer}
  .ck-tick.on>span{text-decoration:line-through;opacity:.55}.ck-tick small{color:var(--mut)}
  .ck-tick em{font-style:normal;font-weight:800;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--bg);border:1px solid var(--line);margin-right:6px;font-size:12px}
  .ck-step{display:flex;flex-direction:column}.ck-tm{align-self:flex-start;margin:2px 0 6px 30px}.ck-tm .ring{color:#22c55e;font-weight:800}
  .ck-done{margin:10px 0 0;font-weight:700;color:#22c55e}.ck-acts{margin:4px 0 20px}
  @media(max-width:760px){.ck-grid{grid-template-columns:1fr}}`;
  function draw() {
    const root = document.getElementById('app'); if (!root || window.VIEW !== 'cooking') return;
    const r = cur();
    root.innerHTML = `<div class="gm-page ck-page" id="cooking"><style>${CSS}</style>${r ? guideHTML(r) : listHTML() + rowsHTML()}</div>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-ck]'); if (!b || window.VIEW !== 'cooking') return;
    const a = b.dataset.ck, v = b.dataset.v, r = cur();
    if (a === 'close') return window.openNavPage ? openNavPage('fun') : history.back();
    if (a === 'list') { open = null; window.scrollTo(0, 0); return draw(); }
    if (a === 'open') { open = v; window.scrollTo(0, 0); return draw(); }
    if (a === 'pickvid') { if (busy) return; link = 'https://www.youtube.com/watch?v=' + v; paste = ''; window.scrollTo(0, 0); return make(); }
    if (a === 'make') { link = document.getElementById('ck-link')?.value || ''; paste = document.getElementById('ck-text')?.value || ''; return make(); }
    if (!r) return;
    if (a === 'reset') { r.done = {}; keep(); draw(); }
    else if (a === 'del') { if (!r.delAsk) { r.delAsk = true; draw(); setTimeout(() => { delete r.delAsk; draw(); }, 4000); return; } list = list.filter(x => x !== r); open = null; keep(); draw(); }
    else if (a === 'timer') { const k = r.id + '-' + v; if (timers[k]) delete timers[k]; else { timers[k] = Date.now() + r.steps[+v].minutes * 60000; setTimeout(timerTick, 50); } draw(); }
  });
  document.addEventListener('change', e => {
    const b = e.target.closest?.('[data-ck="tick"]'); if (!b || window.VIEW !== 'cooking') return;
    const r = cur(); if (!r) return; r.done[b.dataset.v] = b.checked; keep(); draw();
  });
  window.cookingMount = () => { list = read(); draw(); };
})();
