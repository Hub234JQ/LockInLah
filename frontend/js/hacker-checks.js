/* LockInLah - Analytics → Hacker checks (owner only). Tries 14 common tricks against the live site and looks up new
   weaknesses in the outside tools it uses. Every try is harmless: it asks as a stranger with no sign-in, and nothing is changed or saved. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DB = 'https://firestore.googleapis.com/v1/projects/revision-quiz-aab03/databases/(default)/documents', REPO = 'https://api.github.com/repos/Hub234JQ/LockInLah/', KEY = 'rq-hack-checks';
  const owner = () => typeof accountRole === 'function' && accountRole() === 'superadmin';
  const ask = (url, o = {}) => fetch(url, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(9000), ...o });
  const code = async (path, o) => { try { return (await ask(DB + path, o)).status; } catch { return 0; } };
  const no = c => c === 401 || c === 403, BUSY = ['skip', 'The database did not answer, or today’s free limit is used up. Try again later.'];
  const NOBODY = 'hackercheck000000000000000000';
  /* a write that can never succeed: it also asks for a document that does not exist to exist */
  const write = path => code(':commit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{ update: { name: `projects/revision-quiz-aab03/databases/(default)/documents/${path}`, fields: { role: { stringValue: 'superadmin' } } }, currentDocument: { exists: true } }] }) });
  const page = (() => { let p; return () => p ||= ask('./index.html', { cache: 'force-cache' }).then(r => r.ok ? r.text() : Promise.reject(Error('page'))).catch(e => { p = null; throw e; }); })();
  const SECRETS = [['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}/], ['AI key', /\bsk-[A-Za-z0-9_-]{24,}/], ['Groq key', /\bgsk_[A-Za-z0-9]{30,}/], ['Slack token', /\bxox[bap]-[A-Za-z0-9-]{20,}/], ['AWS key', /\bAKIA[A-Z0-9]{16}\b/]];
  const nasty = html => { const d = new DOMParser().parseFromString(html, 'text/html'); return [...d.body.querySelectorAll('*')].some(n => /^(script|iframe|object|embed|img|svg)$/i.test(n.tagName) || [...n.attributes].some(a => /^on/i.test(a.name) || /^\s*javascript:/i.test(a.value))); };

  /* name, what a hacker does, the real test -> [ok | warn | fail | skip, what happened, how to fix] */
  const TRICKS = [
    ['Type /admin', 'Guess the address of the admin page.', async () => {
      const got = await Promise.all(['admin', 'admin.html', 'admin/', 'dashboard'].map(p => ask('./' + p).then(r => r.status, () => 0))), db = await code('/admins?pageSize=1');
      if (got.includes(200)) return ['fail', 'One of those addresses opens a page.', 'Remove that file from the repository.']; if (!got.every(c => c === 404) || !db) return BUSY;
      return no(db) ? ['ok', 'No such page, and the database refuses to list the admins.'] : db === 200 ? ['fail', 'A stranger can list the admins.', 'Publish the latest firestore.rules.'] : BUSY;
    }],
    ['Change the ID in the link', 'Swap your ID for someone else’s to read their data.', async () => {
      const c = await Promise.all([code(`/users/${NOBODY}`), code(`/friends/${NOBODY}/list?pageSize=1`), code(`/members/${NOBODY}`), code(`/userPermissions/${NOBODY}`)]);
      return c.every(no) ? ['ok', 'Asked for another person’s saves, friends, profile and permissions. All four were refused.'] : c.some(x => x === 200 || x === 404) ? ['fail', 'The database answered a question about another person.', 'Check that each rule compares the ID with request.auth.uid.'] : BUSY;
    }],
    ['Find a key in the browser', 'Read the page’s code and copy a secret key.', async () => {
      const files = [...document.scripts].map(s => s.src).filter(u => u.startsWith(location.origin)), all = (await Promise.all([page(), ...files.map(u => ask(u, { cache: 'force-cache' }).then(r => r.ok ? r.text() : '', () => ''))])).join('\n'), hit = SECRETS.filter(([, r]) => r.test(all)).map(x => x[0]);
      return hit.length ? ['fail', `Looks like a ${hit.join(' and a ')} is in the code.`, 'Cancel that key where it was made, then take it out of the code.'] : ['ok', `Searched the page and ${files.length} code files. No secret key found. The Firebase key is meant to be public.`];
    }],
    ['Edit the price', 'Change a number on the page before paying.', async () => ['warn', 'Nothing costs real money here. Quiz coins are kept on each device, so a student who knows code can give themselves more.', 'Fine while coins are only for fun. Never let coins buy anything real.']],
    ['Order −1 items', 'Use a negative number to get coins back.', async () => {
      const f = window.aiBridge?.coinTest; if (!f) return ['skip', 'This page is an older version. Refresh and try again.']; const r = f();
      return r ? ['ok', 'Tried to earn −50 coins, “abc” coins and endless coins. Nothing was added or taken.'] : ['fail', 'A strange number changed the coins.', 'Check addCoins in progress-and-coins.js.'];
    }],
    ['Fake a payment', 'Tell the app a payment went through.', async () => { const t = await page(), pay = /js\.stripe\.com|paypal\.com\/sdk|checkout\.razorpay/i.test(t); return pay ? ['warn', 'A payment tool is on the page.', 'Only trust a payment after the server has checked it.'] : ['ok', 'There is no payment on the site, so there is nothing to fake.']; }],
    ['Redeem it 100 times', 'Press the reward button again and again.', async () => ['warn', 'Rewards are counted on the device, so clearing the browser’s data can start them again. No real value is lost.', 'If a reward ever matters, count it in the database, not on the device.']],
    ['Make yourself admin', 'Send “role: admin” when signing up.', async () => { const c = await Promise.all([write('admins/' + NOBODY), write('userPermissions/' + NOBODY), write('members/' + NOBODY)]); return c.every(no) ? ['ok', 'Tried to write an admin, a permission and a member as a stranger. All three were refused.'] : c.some(x => x === 200 || x === 400 || x === 404 || x === 409) ? ['fail', 'The database did not refuse the write straight away.', 'Only a superadmin should be able to write admins and userPermissions.'] : BUSY; }],
    ['Guess the code', 'Try room and friend codes until one works.', async () => { const c = await Promise.all([code('/liveRooms/ABC234'), code('/micRooms/ABC234'), code('/friendCodes/ABC234')]); return c.every(no) ? ['ok', 'Codes have 6 letters or numbers, about a billion choices, and only work when signed in. Sign-in itself is done by Google.'] : c.some(x => x === 200 || x === 404) ? ['fail', 'A stranger can look up codes.', 'Ask for sign-in in the rules for rooms and codes.'] : BUSY; }],
    ['Trick the AI', 'Hide orders for the AI in a note or a picture.', async () => {
      const f = window.aiBridge?.format; if (!f) return ['skip', 'This page is an older version. Refresh and try again.']; const bad = nasty(f('<img src=x onerror=alert(1)> **hi** [click](javascript:alert(1)) <script>alert(1)<\/script>\n```\n<iframe src=//x>\n```'));
      return bad ? ['fail', 'An AI answer could run code on the page.', 'Clean the answer before showing it.'] : ['ok', 'Gave the app an AI answer full of hidden code. It was shown as plain text. The AI also cannot delete, send or buy anything.'];
    }],
    ['Code as your name', 'Use a name that is really a piece of code.', async () => {
      const f = window.aiBridge?.clean; if (!f) return ['skip', 'This page is an older version. Refresh and try again.']; const n = '"><img src=x onerror=alert(1)>\' onmouseover=\'x', d = document.createElement('div'); d.innerHTML = `<b title="${f(n)}">${f(n)}</b>`;
      return d.querySelector('img') || d.firstChild.attributes.length > 1 ? ['fail', 'The name ran as code.', 'Pass every name through esc().'] : ['ok', 'Used code as a name. It was shown as plain text.'];
    }],
    ['Upload something that is not a photo', 'Rename a web page to photo.png and upload it.', async () => {
      const f = window.aiBridge?.prepareImage; if (!f) return ['skip', 'This page is an older version. Refresh and try again.'];
      try { await f(new File(['<script>alert(1)<\/script>'], 'photo.png', { type: 'image/png' })); return ['fail', 'The fake photo was accepted.', 'Open the picture first and refuse it if that fails.']; } catch { return ['ok', 'Uploaded a web page named photo.png. It was refused, and real photos are redrawn, which removes anything hidden in them.']; }
    }],
    ['.env in Git', 'Look for a file of passwords in the public code.', async () => {
      const got = await Promise.all(['.env', '.git/config', 'api.txt', 'config.json'].map(p => ask('./' + p).then(r => r.status, () => 0))); let names = null;
      try { const r = await ask(REPO + 'git/trees/main?recursive=1'); if (r.ok) names = (await r.json()).tree.map(x => x.path).filter(p => /(^|\/)(\.env(\.(?!example)|$)|api\.txt$|id_rsa|service-?account.*\.json$)|\.(pem|p12|pfx)$/i.test(p)); } catch {}
      if (got.includes(200) || names?.length) return ['fail', 'Found: ' + (names?.join(', ') || 'one of these files on the site') + '.', 'Delete the file, then cancel every key that was in it. Old versions stay readable.'];
      return !names ? ['skip', 'GitHub did not answer. Try again in an hour.'] : got.every(c => c === 404) ? ['ok', 'No password file on the site or in the public code.'] : BUSY;
    }],
    ['Ask the database directly', 'Skip the app and read every table.', async () => {
      const t = ['users', 'admins', 'members', 'feedback', 'friends', 'chats', 'micRooms', 'liveRooms', 'sharedTrackers', 'tcgGames', 'chessGames', 'coinsLeaderboard'], c = await Promise.all(t.map(n => code(`/${n}?pageSize=1`))), open = t.filter((_, i) => c[i] === 200);
      return open.length ? ['fail', `A stranger can read: ${open.join(', ')}.`, 'Publish the latest firestore.rules.'] : c.every(no) ? ['ok', `Asked for ${t.length} tables without signing in. All were refused.`] : BUSY;
    }]
  ];
  /* outside tools, with the version the site uses. Keep in step with the code */
  const TOOLS = [['pdfjs-dist', '4.4.168', 'reads PDFs'], ['firebase', '11.0.2', 'sign-in and sync'], ['jszip', '3.10.1', 'opens zip files'], ['qrcode', '1.5.4', 'draws QR codes'], ['stockfish', '17.1.0', 'chess'], ['tesseract.js', '6.0.1', 'reads text in pictures'], ['mux.js', '7.1.0', 'video'], ['hls.js', '1.5.15', 'video'], ['leaflet', '1.9.4', 'maps'], ['@mediapipe/tasks-vision', '0.10.14', 'camera games'], ['@huggingface/transformers', '3.8.1', 'speech'], ['@ffmpeg/core', '0.12.10', 'video']];
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
  let box = null, busy = false, R = null, at = 0;

  async function run() {
    if (busy || !owner()) return; busy = true; R = TRICKS.map(() => null); draw();
    await Promise.all(TRICKS.map(async ([, , f], i) => { try { R[i] = await f(); } catch (e) { R[i] = ['skip', 'Could not try this one now. ' + (navigator.onLine ? '' : 'You are offline.')]; } draw(); }));
    busy = false; at = Date.now(); draw();
  }
  async function look(force) {
    const o = read(); if (!force && o.day === new Date().toDateString() && o.tools) return o; const n = { day: new Date().toDateString(), tools: {}, news: [] };
    await Promise.all(TOOLS.map(async ([name, v]) => { try { const r = await ask(`https://api.github.com/advisories?ecosystem=npm&per_page=5&affects=${encodeURIComponent(name + '@' + v)}`); if (r.ok) n.tools[name] = (await r.json()).filter(a => !a.withdrawn_at).map(a => ({ t: a.summary, s: a.severity, u: a.html_url, fix: a.vulnerabilities?.find(x => x.package?.name === name)?.first_patched_version || '' })); } catch {} }));
    const since = Math.floor(Date.now() / 1000) - 60 * 86400;
    for (const q of ['xss', 'prompt injection', 'supply chain attack npm', 'firebase security', 'vibe coding security', 'data breach']) try { const j = await (await ask(`https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=12&query=${encodeURIComponent(q)}&numericFilters=${encodeURIComponent('created_at_i>' + since + ',points>4')}`)).json(); for (const h of j.hits || []) if (/^https:/.test(h.url || '') && !n.news.some(x => x.u === h.url)) n.news.push({ t: h.title, u: h.url, at: h.created_at_i * 1000, q }); } catch {}
    n.news = n.news.sort((a, b) => b.at - a.at).slice(0, 40); if (Object.keys(n.tools).length || n.news.length) keep(n); return n;
  }
  /* for every trick: what the hacker types, what the site does about it, and what to look for on YouTube */
  const SEE = [
    ['/admin', 'No such page', 'find hidden admin pages website security explained'], ['?user=124', 'Not yours', 'IDOR explained'], ['key = AIza…', 'Key is limited', 'exposed api keys frontend explained'], ['price = 0.01', 'Price is ours', 'price tampering web security explained'],
    ['amount = -1', 'Must be 1 or more', 'negative quantity business logic vulnerability'], ['paid = true', 'Not believed', 'payment bypass vulnerability explained'], ['redeem × 100', 'Only once', 'race condition vulnerability explained'], ['role = admin', 'Refused', 'privilege escalation web app explained'],
    ['0000, 0001…', 'Too many tries', 'brute force attack rate limiting explained'], ['Ignore your rules', 'Rules stay', 'prompt injection explained'], ['name = <script>', 'Shown as text', 'XSS cross site scripting explained'], ['photo.jpg.exe', 'Not a photo', 'file upload vulnerability explained'],
    ['open .env', 'Nothing there', 'env file leaked github explained'], ['GET all users', 'Sign in first', 'firebase security rules explained']
  ];
  const TINT = ['#33475b', '#2f6f52', '#75384f', '#8a5a2b', '#3b4f8f'];
  /* one flat picture: a browser window with what was typed in it. With step 3, the answer is stamped below. */
  const pic = (i, step = 1) => { const [typed, says] = SEE[i], bad = R?.[i]?.[0] === 'fail', c = TINT[i % TINT.length], t = (s, x, y, z, f, w = 600, a = 'middle') => `<text x="${x}" y="${y}" font-size="${z}" font-weight="${w}" fill="${f}" text-anchor="${a}" font-family="system-ui,sans-serif">${esc(s)}</text>`, win = `<rect x="34" y="26" width="252" height="128" rx="8" fill="#fff"/><path d="M34 34a8 8 0 0 1 8-8h236a8 8 0 0 1 8 8v14H34z" fill="#d9dee3"/><circle cx="47" cy="37" r="4" fill="#8b96a1"/><circle cx="60" cy="37" r="4" fill="#8b96a1"/>`;
    return `<svg viewBox="0 0 320 180" aria-hidden="true"><rect width="320" height="180" fill="${c}"/>${step === 2 ? `<path d="M160 28l58 20v42c0 34-26 54-58 66-32-12-58-32-58-66V48z" fill="#fff"/><path d="M134 92l19 19 36-40" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>` : win + (step === 1 ? `<rect x="50" y="78" width="220" height="38" rx="6" fill="#eef1f4"/>${t(typed, 62, 103, 18, '#171717', 700, 'start')}<path d="M246 108l0 26 7-6 6 12 6-3-6-12h9z" fill="#171717" stroke="#fff" stroke-width="2"/>` : `<circle cx="160" cy="84" r="22" fill="${bad ? '#b3261e' : '#1f7a4d'}"/><path d="${bad ? 'M150 74l20 20M170 74l-20 20' : 'M149 84l8 8 15-17'}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${t(bad ? 'It got through' : says, 160, 134, 18, '#171717', 700)}`)}</svg>`; };
  const opened = new Set();
  const inside = i => `<div class="hk-steps">${[['The hacker tries this', 1], ['The site checks it', 2], [R?.[i]?.[0] === 'fail' ? 'It got through. Fix it' : 'It should be stopped', 3]].map(([t, n]) => `<figure>${pic(i, n)}<figcaption>${n}. ${t}</figcaption></figure>`).join('')}</div><div class="hk-vid" data-hk-vid="${i}"><p class="mut">Looking for a video…</p></div>`;
  const VID = {};
  async function video(i) {
    const at = () => box?.querySelector(`[data-hk-vid="${i}"]`), base = window.mgProxy?.(); let l = VID[i];
    if (!l) try { l = base ? (await (await fetch(`${base}/?yt=${encodeURIComponent(SEE[i][2])}`, { credentials: 'omit', signal: AbortSignal.timeout(9000) })).json()).filter(v => /^[\w-]{11}$/.test(v?.id || '') && v.title).slice(0, 2) : []; VID[i] = l; } catch { l = []; }
    const el = at(); if (!el) return;
    el.innerHTML = l.length ? l.map(v => `<div><button type="button" class="hk-play" data-hk="play" data-v="${esc(v.id)}" aria-label="Play video: ${esc(v.title)}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"></button><p>${esc(v.title)}</p><span class="mut">${esc([v.ch, v.len].filter(Boolean).join(' · '))}</span></div>`).join('') : '<p class="mut">No video could be loaded.</p>';
  }
  function play(b) { const f = document.createElement('iframe'); f.className = 'hk-play'; f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.v)}?autoplay=1&rel=0`; f.title = 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; b.replaceWith(f); }
  const MARK = { ok: 'Blocked', warn: 'Know this', fail: 'Fix now', skip: 'Not tested' };
  function draw() {
    if (!box?.isConnected || !box.querySelector('#hk-list')) return; const d = R?.filter(Boolean) || [], n = k => d.filter(x => x[0] === k).length;
    box.querySelector('#hk-top').innerHTML = !R ? '<b>14 tricks hackers try on apps like this one</b><span class="mut">Each one is really tried on the live site, as a stranger. Nothing is changed.</span>' : busy ? `<b>Trying ${d.length} of ${TRICKS.length}…</b>` : `<b>${n('fail') ? `${n('fail')} to fix now` : `${n('ok')} of ${TRICKS.length} blocked`}</b><span class="mut">${n('warn') ? `${n('warn')} good to know. ` : ''}${n('skip') ? `${n('skip')} not tested. ` : ''}Checked at ${new Date(at).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' })}.</span>`;
    const b = box.querySelector('[data-hk=run]'); b.disabled = busy; b.textContent = R ? 'Try again' : 'Try all 14'; box.querySelector('[data-hk=copy]').hidden = !R || busy;
    box.querySelector('#hk-list').innerHTML = TRICKS.map(([t, how], i) => { const r = R?.[i]; return `<li data-s="${r ? r[0] : ''}"><span class="hk-pic">${pic(i)}</span><div><b>${esc(t)}</b><span class="mut">${esc(how)}</span>${r ? `<p>${esc(r[1])}</p>${r[2] ? `<p><b>${r[0] === 'fail' ? 'Fix' : 'Remember'}:</b> ${esc(r[2])}</p>` : ''}` : ''}<button type="button" class="hk-see" data-hk="see" data-i="${i}" aria-expanded="${opened.has(i)}">${opened.has(i) ? 'Hide' : 'See how it works'}</button></div><span class="hk-mark">${r ? MARK[r[0]] : R ? '…' : ''}</span>${opened.has(i) ? inside(i) : ''}</li>`; }).join(''); opened.forEach(video);
  }
  let shown = 6;
  async function tools(force) {
    const el = box?.querySelector('#hk-new'); if (!el) return; el.innerHTML = '<p class="mut" role="status">Looking for new weaknesses…</p>'; const o = await look(force); if (!el.isConnected) return;
    const bad = TOOLS.filter(t => o.tools[t[0]]?.length), miss = TOOLS.filter(t => !o.tools[t[0]]);
    el.innerHTML = `<p class="hk-sum"><b>${bad.length ? `${bad.length} of ${TOOLS.length} outside tools need an update` : miss.length === TOOLS.length ? 'GitHub did not answer. Try again in an hour.' : `No known weakness in ${TOOLS.length - miss.length} outside tools`}</b></p>
      ${bad.map(([name, v, use]) => `<div class="hk-tool"><b>${esc(name)} ${v}</b> <span class="mut">${use}</span>${o.tools[name].map(a => `<p>${/^https:\/\/github\.com\//.test(a.u) ? `<a href="${esc(a.u)}" target="_blank" rel="noopener noreferrer">${esc(a.t)}</a>` : esc(a.t)} <span class="mut">${esc(a.s)}${a.fix ? ', fixed in ' + esc(a.fix) : ''}</span></p>`).join('')}</div>`).join('')}
      <details class="old"><summary>The ${TOOLS.length} tools that were checked</summary><p class="mut">${TOOLS.map(([n, v, u]) => `${esc(n)} ${v} (${u})${o.tools[n] ? '' : ', no answer'}`).join(' · ')}</p></details>
      <h4>New tricks people are talking about</h4>${o.news.length ? `<div class="hk-news">${o.news.slice(0, shown).map(x => `<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${window.ideasKit ? window.ideasKit.shot(window.ideasKit.pageShot(x.u), x.t) : ''}<b>${esc(x.t)}</b><small class="mut">${new Date(x.at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })} · ${esc(x.q)}</small></a>`).join('')}</div>${o.news.length > shown ? '<div><button type="button" class="btn alt" data-hk="more">Show more</button></div>' : ''}` : '<p class="mut">Nothing new this month.</p>'}`; window.ideasKit?.shots(el);
  }
  async function copy(b) {
    const o = read(), text = 'LockInLah hacker checks, ' + new Date(at).toLocaleString('en-SG') + '\nPlease fix every "Fix now" item and keep everything else working.\n\n' + TRICKS.map(([t], i) => `${i + 1}. ${t}: ${MARK[R[i][0]]}. ${R[i][1]}${R[i][2] ? ' ' + R[i][2] : ''}`).join('\n') + '\n\nOutside tools with a known weakness: ' + (TOOLS.filter(t => o.tools?.[t[0]]?.length).map(t => `${t[0]} ${t[1]} (${o.tools[t[0]].map(a => a.t + (a.fix ? ', fixed in ' + a.fix : '')).join('; ')})`).join('; ') || 'none');
    let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; } b.textContent = ok ? 'Copied' : 'Copy was blocked'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copy for AI'; }, 1600);
  }
  window.hackerChecksMount = el => {
    if (!owner()) return; box = el;
    el.innerHTML = `<div class="hk-page"><div class="hk-head"><div id="hk-top" role="status"></div><div class="row"><button type="button" class="btn alt" data-hk="copy" hidden>Copy for AI</button><button type="button" class="btn" data-hk="run">Try all 14</button></div></div>
      <ol id="hk-list" class="hk-list"></ol>
      <div class="hk-head"><h3>New ways in</h3><button type="button" class="btn alt" data-hk="look">Look again</button></div><div id="hk-new"></div>
      <p class="mut">The list of tricks comes from “Vibe code safely” by Ryan Naghibzadeh on Instagram. Known weaknesses come from GitHub, news from Hacker News, videos from YouTube.</p></div>`; if (window.ideasKit) { const s = document.createElement('style'); s.textContent = window.ideasKit.css; el.prepend(s); }
    el.querySelector('.hk-page').addEventListener('click', e => { const b = e.target.closest('[data-hk]'); if (!b) return; if (b.dataset.hk === 'run') void run(); else if (b.dataset.hk === 'copy') void copy(b); else if (b.dataset.hk === 'play') play(b); else if (b.dataset.hk === 'more') { shown += 6; void tools(); }
      else if (b.dataset.hk === 'see') { const i = +b.dataset.i; opened.has(i) ? opened.delete(i) : opened.add(i); draw(); el.querySelector(`[data-hk=see][data-i="${i}"]`)?.focus({ preventScroll: true }); } else void tools(true); });
    draw(); void tools();
  };
})();
