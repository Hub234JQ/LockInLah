/* LockInLah - the safety posts in Analytics → Ideas & safety (owner only, drawn by ideas.js). Tries 14 common tricks against the live site and looks up new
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
  /* the last results are kept on this device, so the posts still show them after a reload */
  const old = read().r, got = Array.isArray(old) && old.length === TRICKS.length && old.every(x => Array.isArray(x) && x.length >= 2);
  let busy = false, R = got ? old : null, at = got ? read().at || 0 : 0;

  const tryOne = async i => { try { R[i] = await TRICKS[i][2](); } catch { R[i] = ['skip', 'Could not try this one now. ' + (navigator.onLine ? '' : 'You are offline.')]; } };
  /* tries all of them, or only one, and tells the page after each */
  async function run(tick, one) {
    if (busy || !owner()) return; busy = true; const was = R; R = TRICKS.map((_, i) => one == null ? null : was?.[i] || null); if (one != null) R[one] = null; tick(one);
    await Promise.all((one == null ? TRICKS.map((_, i) => i) : [one]).map(async i => { await tryOne(i); tick(i); }));
    busy = false; if (one == null) at = Date.now(); if (R.every(Boolean)) keep({ ...read(), r: R, at }); tick(one);
  }
  async function look(force) {
    const o = read(); const today = o.day === new Date().toDateString() && o.tools; if (!force && today && (Object.keys(o.tools).length || Date.now() - (o.tried || 0) < 3600000)) return o; const n = { ...o, day: new Date().toDateString(), tried: Date.now(), tools: {}, news: [] };
    await Promise.all(TOOLS.map(async ([name, v]) => { try { const r = await ask(`https://api.github.com/advisories?ecosystem=npm&per_page=5&affects=${encodeURIComponent(name + '@' + v)}`); if (r.ok) n.tools[name] = (await r.json()).filter(a => !a.withdrawn_at).map(a => ({ t: a.summary, s: a.severity, u: a.html_url, fix: a.vulnerabilities?.find(x => x.package?.name === name)?.first_patched_version || '' })); } catch {} }));
    const since = Math.floor(Date.now() / 1000) - 60 * 86400;
    for (const q of ['xss', 'prompt injection', 'supply chain attack npm', 'firebase security', 'vibe coding security', 'data breach']) try { const j = await (await ask(`https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=12&query=${encodeURIComponent(q)}&numericFilters=${encodeURIComponent('created_at_i>' + since + ',points>4')}`)).json(); for (const h of j.hits || []) if (/^https:/.test(h.url || '') && !n.news.some(x => x.u === h.url)) n.news.push({ t: h.title, u: h.url, at: h.created_at_i * 1000, q, p: h.points, c: `https://news.ycombinator.com/item?id=${h.objectID}` }); } catch {}
    n.news = n.news.sort((a, b) => b.at - a.at).slice(0, 40); /* GitHub answers only so many times an hour: what it said last time stays */
    if (!Object.keys(n.tools).length) n.tools = o.tools || {}; if (!n.news.length) n.news = o.news || [];
    if (Object.keys(n.tools).length || n.news.length) keep({ ...n, r: read().r, at: read().at }); return n;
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
  const inside = i => `<div class="hk-steps">${[['The hacker tries this', 1], ['The site checks it', 2], [R?.[i]?.[0] === 'fail' ? 'It got through. Fix it' : 'It should be stopped', 3]].map(([t, n]) => `<figure>${pic(i, n)}<figcaption>${n}. ${t}</figcaption></figure>`).join('')}</div><div class="hk-vid" data-hk-vid="${i}"><p class="mut">Looking for a video…</p></div>`;
  const VID = {};
  async function video(i, box) {
    const at = () => box.querySelector(`[data-hk-vid="${i}"]`), base = window.mgProxy?.(); let l = VID[i];
    if (!l) try { l = base ? (await (await fetch(`${base}/?yt=${encodeURIComponent(SEE[i][2])}`, { credentials: 'omit', signal: AbortSignal.timeout(9000) })).json()).filter(v => /^[\w-]{11}$/.test(v?.id || '') && v.title).slice(0, 2) : []; VID[i] = l; } catch { l = []; }
    const el = at(); if (!el) return;
    el.innerHTML = l.length ? l.map(v => `<div><button type="button" class="hk-play" data-idx="hkplay" data-v="${esc(v.id)}" aria-label="Play video: ${esc(v.title)}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"></button><p>${esc(v.title)}</p><span class="mut">${esc([v.ch, v.len].filter(Boolean).join(' · '))}</span></div>`).join('') : '';
  }
  function play(b) { const f = document.createElement('iframe'); f.className = 'hk-play'; f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.v)}?autoplay=1&rel=0`; f.title = 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; b.replaceWith(f); }
  /* mark, then what it means */
  const MARK = { ok: 'Blocked', warn: 'Know this', fail: 'Fix now', skip: 'Not tested' };
  const count = k => (R || []).filter(x => x?.[0] === k).length;
  function top() {
    if (busy && R.filter(Boolean).length < TRICKS.length) return [`Trying ${R.filter(Boolean).length} of ${TRICKS.length}…`, 'Each one is really tried on the live site, as a stranger. Nothing is changed.'];
    if (!R || !R.every(Boolean)) return ['Safety checks', `${TRICKS.length} tricks hackers try. Each one is really tried on the live site, as a stranger. Nothing is changed.`];
    return [count('fail') ? `Safety checks: ${count('fail')} to fix now` : `Safety checks: ${count('ok')} of ${TRICKS.length} blocked`, `${count('warn') ? `${count('warn')} good to know. ` : ''}${count('skip') ? `${count('skip')} not tested. ` : ''}Checked ${new Date(at).toLocaleString('en-SG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.`];
  }
  const link = (u, t, ok) => ok.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>` : esc(t);
  const badTools = o => TOOLS.filter(t => o.tools?.[t[0]]?.length);
  function toolsHTML(o) {
    const bad = badTools(o), miss = TOOLS.filter(t => !o.tools?.[t[0]]);
    return `<p><b>${bad.length ? `${bad.length} of ${TOOLS.length} outside tools need an update` : miss.length === TOOLS.length ? 'GitHub did not answer. Try again in an hour.' : `No known weakness in ${TOOLS.length - miss.length} outside tools`}</b></p>
      ${bad.map(([name, v, use]) => `<div class="hk-tool"><b>${esc(name)} ${v}</b> <span class="mut">${use}</span>${o.tools[name].map(a => `<p>${link(a.u, a.t, /^https:\/\/github\.com\//)} <span class="mut">${esc(a.s)}${a.fix ? ', fixed in ' + esc(a.fix) : ''}</span></p>`).join('')}</div>`).join('')}
      <h4>The ${TOOLS.length} outside tools</h4><ul>${TOOLS.map(([n, v, u]) => `<li>${esc(n)} ${v}, ${u}${o.tools?.[n] || miss.length === TOOLS.length ? '' : ' (no answer)'}</li>`).join('')}</ul>`;
  }
  const oneLine = i => `${TRICKS[i][0]}: ${R?.[i] ? `${MARK[R[i][0]]}. ${R[i][1]}${R[i][2] ? ' ' + R[i][2] : ''}` : 'Not tested yet.'}`;
  /* what goes to the AI: all checks, or one */
  function report(i) {
    const o = read(), bad = badTools(o);
    return (i == null ? 'LockInLah safety checks, ' + new Date(at || Date.now()).toLocaleString('en-SG') + '\nPlease fix every "Fix now" item and keep everything else working.\n\n' + TRICKS.map((_, k) => `${k + 1}. ${oneLine(k)}`).join('\n') : `A safety check of my site LockInLah (https://hub234jq.github.io/LockInLah/, code: https://github.com/Hub234JQ/LockInLah).\nThe trick: ${TRICKS[i][1]}\n${oneLine(i)}\nPlease check the code for this trick, fix it if needed, and keep everything else working.`)
      + (i == null ? '\n\nOutside tools with a known weakness: ' + (bad.map(t => `${t[0]} ${t[1]} (${o.tools[t[0]].map(a => a.t + (a.fix ? ', fixed in ' + a.fix : '')).join('; ')})`).join('; ') || 'none') : '');
  }
  window.hackerKit = { owner, names: TRICKS.map(x => x.slice(0, 2)), result: i => R?.[i] || null, mark: i => R?.[i] ? MARK[R[i][0]] : busy && R ? '…' : 'Not tested yet', done: () => !!R && !busy, busy: () => busy, top, run, look, saved: read, badTools, toolsHTML, report, pic, inside, video, play };
})();
