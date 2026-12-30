#!/usr/bin/env node
/* LockInLah AI team page: a small site on this laptop only (http://127.0.0.1:4317).
   See which AI works on what, give an AI a task (its own folder + claim + a prompt to paste),
   end claims, tidy folders, and see recent pushes per AI.
     node tools/team-site.mjs            (or double-click .git/lil-team/AI Team.cmd)
   Rules: docs/AI-TEAM.md. Nothing here is online: it listens on 127.0.0.1 only. */
import { createServer } from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* run from tools/ or from the copy in .git/lil-team: either way work in the repo */
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = HERE.includes(`${sep}.git${sep}`) ? resolve(HERE, '..', '..') : resolve(HERE, '..');
process.chdir(REPO);
const T = await import(pathToFileURL(join(HERE, 'team.mjs')).href);

const PORT = Number(process.env.LIL_TEAM_PORT) || 4317;
const TEAM_TOOL = dir => existsSync(join(dir, 'tools', 'team.mjs')) ? join(dir, 'tools', 'team.mjs') : join(HERE, 'team.mjs');

/* Light on the laptop: GitHub at most once a minute, folders every 30 s, pushes only when GitHub moves. */
let statusCache = null, statusAt = 0, desksCache = null, desksAt = 0, pushCache = null, pushKey = '';
const git1 = a => { try { return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
function state(force) {
  const now = Date.now();
  if (force || !statusCache || now - statusAt > 60e3) { statusCache = T.status({ fetch: true }); statusAt = now; }
  if (force || !desksCache || now - desksAt > 30e3) { desksCache = T.desks(); desksAt = now; }
  const key = git1(['rev-parse', 'origin/main']) + JSON.stringify(T.authors());
  if (force || key !== pushKey) { pushCache = T.pushes(60); pushKey = key; }
  return { status: statusCache, claims: T.listClaims(), desks: desksCache, pushes: pushCache, ais: T.AIS, authors: T.authors(), now };
}
const forget = () => { desksAt = 0; pushKey = ''; };

/* Stops by itself 30 min after the last page window closes, so it never sits in memory forgotten. */
let lastSeen = Date.now();
setInterval(() => { if (Date.now() - lastSeen > 30 * 60e3) { console.log('No team page open for 30 min, stopping.'); process.exit(0); } }, 60e3).unref();

/* Opens the page in its own app window (no tabs or address bar), using Chrome or Edge if found. */
function openWindow(url) {
  if (process.env.LIL_TEAM_NO_OPEN) return;
  const e = process.env, list = process.platform === 'win32' ? [
    join(e.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(e['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(e.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(e['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    join(e.ProgramFiles || 'C:\\Program Files', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ] : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge'];
  const app = list.find(p => p && existsSync(p));
  if (app) spawn(app, [`--app=${url}`, '--window-size=1280,880'], { detached: true, stdio: 'ignore' }).unref();
  else spawn(process.platform === 'win32' ? 'cmd' : 'xdg-open', process.platform === 'win32' ? ['/c', 'start', '', url] : [url], { detached: true, stdio: 'ignore' }).unref();
}

function promptFor({ task, by, dir, area, files, hours, next }) {
  return [
    `You are ${by}, part of the LockInLah AI team. Read docs/AI-TEAM.md first and follow it.`,
    ``,
    `Task: ${task}`,
    ``,
    `Work only in this folder (already up to date with GitHub):`,
    `  ${dir}`,
    `Your claim is "${area}"${files.length ? ` on ${files.join(', ')}` : ''} for ${hours} h. If you need more files, claim them too:`,
    `  node tools/team.mjs claim "${area}" --by ${by} --files <files>`,
    `Check what other AIs hold first (node tools/team.mjs list) and never change or undo their work.`,
    ``,
    `When it works:`,
    `  1. node tools/site.mjs sync`,
    `  2. raise APP_SHELL_VERSION (frontend/pages/shared/update-notice.js) and app-shell-vNNN (sw.js) to GitHub's version + 1 (now v${next ?? '?'})`,
    `  3. node tools/team.mjs check`,
    `  4. git fetch origin && git merge origin/main, then git push origin HEAD:main (never --no-verify, never force)`,
    `  5. node tools/team.mjs done "${area}" --by ${by}`,
    `Is it live? Run node tools/team.mjs live (about 1 second). Never wait on GitHub build jobs to answer that.`,
    `Tell me what you changed in a few short lines, and show it: a screenshot of each changed screen (laptop and phone width if it looks different), or a short video/GIF when it moves. Pictures over long text.`,
  ].join('\n');
}

function giveTask(b) {
  const task = String(b.task || '').trim(), by = String(b.by || '').trim().slice(0, 30);
  if (task.length < 4) return { error: 'Write what the AI should do.' };
  if (!by) return { error: 'Pick which AI does it.' };
  const files = T.splitFiles(b.files), hours = Math.min(12, Math.max(1, Number(b.hours) || 4));
  const area = task.replace(/\s+/g, ' ').slice(0, 60);
  const first = T.addClaim({ area, by, files, hours, folder: '' });   // check for clashes before making a folder
  if (first.clash) return { clash: first.clash };
  let dir;
  try { dir = T.makeDesk(area, by); } catch (e) { T.endClaim(first.claim.file); return { error: 'Could not make the folder: ' + String(e.message || e).split('\n')[0] }; }
  const { claim } = T.addClaim({ area, by, files, hours, folder: dir });
  return { dir, claim, prompt: promptFor({ task, by, dir, area, files, hours, next: T.status({ fetch: false }).next }) };
}

const deskKnown = dir => T.desks().find(d => resolve(d.dir).toLowerCase() === resolve(String(dir || '')).toLowerCase());
function openFolder(dir) {
  const d = deskKnown(dir); if (!d) return { error: 'Folder not found.' };
  spawn(process.platform === 'win32' ? 'explorer.exe' : 'xdg-open', [d.dir], { detached: true, stdio: 'ignore' }).unref();
  return { ok: true };
}
function checkFolder(dir) {
  const d = deskKnown(dir); if (!d) return Promise.resolve({ error: 'Folder not found.' });
  return new Promise(ok => {
    const p = spawn(process.execPath, [TEAM_TOOL(d.dir), 'check'], { cwd: d.dir });
    let out = ''; p.stdout.on('data', x => out += x); p.stderr.on('data', x => out += x);
    const stop = setTimeout(() => p.kill(), 180e3);
    p.on('close', code => { clearTimeout(stop); ok({ ok: code === 0, out: out.trim() }); });
  });
}

/* ---------- server: 127.0.0.1 only; POST needs our own header, so other sites cannot call it ---------- */
const HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
    ...(type.startsWith('text/html') ? { 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:" } : {}) });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const readBody = req => new Promise((ok, no) => { let s = ''; req.on('data', c => { s += c; if (s.length > 1e5) { no(new Error('too big')); req.destroy(); } }); req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { no(e); } }); });

const server = createServer(async (req, res) => {
  try {
    if (!HOSTS.has(req.headers.host || '')) return send(res, 403, { error: 'Open this page at http://127.0.0.1:' + PORT });
    const url = new URL(req.url, 'http://x');
    if (req.method === 'GET' && url.pathname === '/') return send(res, 200, PAGE, 'text/html; charset=utf-8');
    lastSeen = Date.now();
    if (req.method === 'GET' && url.pathname === '/api/state') return send(res, 200, state(url.searchParams.has('fresh')));
    if (req.method === 'GET' && url.pathname === '/api/ping') return send(res, 200, { ok: true });
    if (req.method !== 'POST' || req.headers['x-team'] !== '1' || (req.headers.origin && !HOSTS.has(req.headers.origin.replace(/^https?:\/\//, '')))) return send(res, 404, { error: 'Not found' });
    const b = await readBody(req);
    const act = {
      '/api/task': () => { forget(); return giveTask(b); },
      '/api/claim/end': () => ({ ok: T.endClaim(b.file) }),
      '/api/desk/remove': () => { forget(); return T.removeDesk(b.dir); },
      '/api/desk/open': () => openFolder(b.dir),
      '/api/desk/check': () => checkFolder(b.dir),
      '/api/author': () => ({ ok: T.setAuthor(b.author, b.ai) }),
      '/api/stop': () => { setTimeout(() => process.exit(0), 200); return { ok: true }; },
      '/api/guard': () => { execFileSync(process.execPath, [join(HERE, 'team.mjs'), 'install'], { cwd: REPO }); statusCache = null; return { ok: true }; },
    }[url.pathname];
    if (!act) return send(res, 404, { error: 'Not found' });
    send(res, 200, await act());
  } catch (e) { send(res, 500, { error: String(e.message || e).split('\n')[0] }); }
});

/* ---------- the page ---------- */
const PAGE = String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI Team · LockInLah</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%236d5cf6'/%3E%3Ccircle cx='11' cy='13' r='4' fill='white'/%3E%3Ccircle cx='21' cy='13' r='4' fill='white' opacity='.75'/%3E%3Crect x='6' y='20' width='20' height='5' rx='2.5' fill='white' opacity='.9'/%3E%3C/svg%3E">
<style>
:root{--bg:#f5f6fa;--card:#fff;--ink:#14161f;--soft:#5d6273;--faint:#9aa0b1;--line:#e5e7ef;--chip:#f0f1f6;--acc:#6d5cf6;--acc-ink:#fff;--ok:#12a46b;--warn:#d98a00;--bad:#e5484d;--shadow:0 1px 2px rgba(20,22,31,.05),0 4px 16px rgba(20,22,31,.05);color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#0f1117;--card:#171a23;--ink:#eceef5;--soft:#a3a9ba;--faint:#6b7184;--line:#262a36;--chip:#20242f;--acc:#8b7dff;--shadow:none;color-scheme:dark}}
*{box-sizing:border-box}html{caret-color:transparent}input,textarea,select{caret-color:auto}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
button,input,textarea,select{font:inherit;color:inherit}
.wrap{max-width:1240px;margin:0 auto;padding:22px 22px 60px}
header{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:18px}
.logo{width:40px;height:40px;border-radius:12px;background:var(--acc);display:grid;place-items:center;flex:none}
h1{font-size:20px;margin:0;letter-spacing:-.01em}.sub{color:var(--soft);font-size:13px}
.pills{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.pill{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;background:var(--card);border:1px solid var(--line);font-size:12.5px;color:var(--soft);white-space:nowrap}
.pill b{color:var(--ink);font-weight:600}.dot{width:8px;height:8px;border-radius:50%;background:var(--faint)}.dot.ok{background:var(--ok)}.dot.bad{background:var(--bad)}.dot.warn{background:var(--warn)}
.grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:18px;align-items:start}
@media (max-width:980px){.grid{grid-template-columns:1fr}.pills{margin-left:0}}
.col{display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}.card{min-width:0}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;box-shadow:var(--shadow);padding:18px}
.card h2{font-size:15px;margin:0;display:flex;align-items:center;gap:8px}.card h2 .n{font-size:12px;color:var(--soft);background:var(--chip);border-radius:999px;padding:1px 8px;font-weight:500}
.card .hint{color:var(--soft);font-size:12.5px;margin:3px 0 14px}
label{display:block;font-size:12.5px;font-weight:600;margin:12px 0 6px;color:var(--soft)}
textarea,input[type=text],select{width:100%;border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:10px 12px;outline:none;transition:border-color .15s,box-shadow .15s}
textarea{min-height:92px;resize:vertical}
textarea:focus,input:focus,select:focus{border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 22%,transparent)}
.who{display:flex;flex-wrap:wrap;gap:8px}
.who button{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--card);border-radius:999px;padding:5px 12px 5px 5px;cursor:pointer;transition:border-color .15s,background .15s}
.who button:hover{border-color:var(--faint)}
.who button[aria-pressed=true]{border-color:var(--c);background:color-mix(in srgb,var(--c) 12%,var(--card));font-weight:600}
.av{width:26px;height:26px;border-radius:50%;background:var(--c,#94a3b8);color:#fff;display:grid;place-items:center;font-size:12px;font-weight:700;flex:none}
.av.lg{width:34px;height:34px;font-size:14px}
.row2{display:grid;grid-template-columns:1fr 150px;gap:12px}@media (max-width:560px){.row2{grid-template-columns:1fr}}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid var(--line);background:var(--card);border-radius:10px;padding:8px 13px;cursor:pointer;font-weight:550;transition:background .15s,border-color .15s,opacity .15s;white-space:nowrap}
.btn:hover{background:var(--chip)}.btn:disabled{opacity:.5;cursor:default}
.btn.pri{background:var(--acc);border-color:var(--acc);color:var(--acc-ink)}.btn.pri:hover{filter:brightness(1.06)}
.btn.sm{padding:5px 10px;font-size:12.5px;border-radius:8px}.btn.danger{color:var(--bad)}.btn.danger.sure{background:var(--bad);border-color:var(--bad);color:#fff}
.actions{display:flex;gap:8px;align-items:center;margin-top:16px;flex-wrap:wrap}
.msg{font-size:13px;color:var(--soft)}.msg.bad{color:var(--bad)}
.result{margin-top:16px;border:1px solid color-mix(in srgb,var(--ok) 40%,var(--line));background:color-mix(in srgb,var(--ok) 6%,var(--card));border-radius:12px;padding:14px}
.result .msg{overflow-wrap:anywhere}.result h3{margin:0 0 4px;font-size:14px;color:var(--ok)}
pre{margin:10px 0 0;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:12px;font:12.5px/1.5 ui-monospace,"Cascadia Code",Consolas,monospace;white-space:pre-wrap;word-break:break-word;max-height:300px;overflow:auto;caret-color:auto}
.list{display:grid;gap:10px}
.item{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid var(--line);border-radius:12px}
.item .main{flex:1;min-width:0}.item .t{font-weight:600;overflow-wrap:anywhere}.item .m{color:var(--soft);font-size:12.5px;margin-top:2px;overflow-wrap:anywhere}
.files{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}.files span{font:11.5px ui-monospace,Consolas,monospace;background:var(--chip);border-radius:6px;padding:2px 7px;color:var(--soft)}
.bar{height:5px;border-radius:9px;background:var(--chip);margin-top:9px;overflow:hidden}.bar i{display:block;height:100%;background:var(--c,var(--acc));border-radius:9px}
.side{display:flex;flex-direction:column;gap:6px;align-items:flex-end}
.tags{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}
.tag{font-size:11.5px;border-radius:6px;padding:2px 7px;background:var(--chip);color:var(--soft);font-weight:550}
.tag.ok{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}.tag.warn{background:color-mix(in srgb,var(--warn) 16%,transparent);color:var(--warn)}.tag.bad{background:color-mix(in srgb,var(--bad) 14%,transparent);color:var(--bad)}
.empty{color:var(--soft);text-align:center;padding:22px 10px;border:1px dashed var(--line);border-radius:12px;font-size:13px}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
.chips button{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:4px 11px;font-size:12.5px;cursor:pointer;display:inline-flex;gap:6px;align-items:center}
.chips button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.chips .c{width:8px;height:8px;border-radius:50%;background:var(--c)}
.push{display:flex;gap:11px;align-items:center;padding:9px 4px;border-bottom:1px solid var(--line)}.push:last-child{border-bottom:0}
.push .main{flex:1;min-width:0}.push .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.push .m{font-size:12px;color:var(--soft)}
.push.wip{opacity:.55}.push code{font:11.5px ui-monospace,Consolas,monospace;color:var(--faint)}
.push select{width:auto;padding:3px 6px;font-size:12px;border-radius:7px}
.scroll{max-height:560px;overflow:auto;margin:0 -4px;padding:0 4px}
details.out summary{cursor:pointer;color:var(--soft);font-size:12.5px;margin-top:8px}
.toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%) translateY(20px);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:10px;opacity:0;transition:.2s;pointer-events:none;font-weight:550}
.toast.on{opacity:1;transform:translateX(-50%)}
.spin{width:14px;height:14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:s .7s linear infinite;display:inline-block}@keyframes s{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
</style></head><body><div class="wrap">
<header>
  <div class="logo"><svg width="22" height="22" viewBox="0 0 32 32"><circle cx="11" cy="12" r="4.5" fill="#fff"/><circle cx="21" cy="12" r="4.5" fill="#fff" opacity=".75"/><rect x="5" y="20" width="22" height="6" rx="3" fill="#fff" opacity=".9"/></svg></div>
  <div><h1>AI Team</h1><div class="sub">LockInLah · every AI works on its own task without undoing the others</div></div>
  <div class="pills" id="pills"></div>
</header>
<div class="grid">
  <div class="col">
    <section class="card" aria-labelledby="h-task">
      <h2 id="h-task">Give a task</h2>
      <p class="hint">The AI gets its own up-to-date folder and a claim, so others keep away. You get a prompt to paste into that AI.</p>
      <form id="task">
        <label for="t-text">What should it do?</label>
        <textarea id="t-text" placeholder="e.g. Make the Weather page load faster on phones" required></textarea>
        <label>Which AI?</label>
        <div class="who" id="t-who" role="group" aria-label="Which AI"></div>
        <div class="row2">
          <div><label for="t-files">Files or folders it will change <span style="font-weight:400">(optional)</span></label>
            <input type="text" id="t-files" placeholder="frontend/js/weather.js, frontend/css/weather/"></div>
          <div><label for="t-hours">Claim for</label>
            <select id="t-hours"><option value="2">2 hours</option><option value="4" selected>4 hours</option><option value="8">8 hours</option><option value="12">12 hours</option></select></div>
        </div>
        <div class="actions"><button class="btn pri" id="t-go" type="submit">Create folder and claim</button><span class="msg" id="t-msg" role="status"></span></div>
      </form>
      <div id="t-out"></div>
    </section>
    <section class="card" aria-labelledby="h-now">
      <h2 id="h-now">Working now <span class="n" id="n-now">0</span></h2>
      <p class="hint">Claims end by themselves. End one early when the AI has finished or got stuck.</p>
      <div class="list" id="now"></div>
    </section>
  </div>
  <div class="col">
    <section class="card" aria-labelledby="h-desks">
      <h2 id="h-desks">AI folders <span class="n" id="n-desks">0</span></h2>
      <p class="hint">Each task's own copy of the project. Remove a folder once its work is on GitHub.</p>
      <div class="list scroll" id="desks"></div>
    </section>
    <section class="card" aria-labelledby="h-push">
      <h2 id="h-push">Recent pushes</h2>
      <p class="hint">Newest first, from GitHub. Tell the page once who an unknown name is.</p>
      <div class="chips" id="filters" role="group" aria-label="Filter by AI"></div>
      <div class="scroll" id="pushes"></div>
    </section>
  </div>
</div></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script>
const COL={Claude:'#d97757',Codex:'#10a37f',Antigravity:'#4285f4',Gemini:'#a142f4',Kiro:'#7b61ff',Cursor:'#64748b',Copilot:'#db61a2',Windsurf:'#0ea5a4',Cline:'#f59e0b',Unknown:'#94a3b8'};
const col=a=>COL[a]||'#'+((([...a].reduce((h,c)=>h*31+c.charCodeAt(0),7)>>>0)%0xaaaaaa)+0x222222).toString(16).slice(0,6);
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const av=(a,lg)=>'<span class="av'+(lg?' lg':'')+'" style="--c:'+col(a)+'" aria-hidden="true">'+esc((a||'?')[0])+'</span>';
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const left=t=>{const m=Math.round((t-Date.now())/6e4);return m<60?m+' min left':(Math.round(m/6)/10)+' h left'};
const FOLDER='<span class="av lg" style="--c:var(--chip);color:var(--soft)" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>';
const short=d=>d.split(/[\\/]/).slice(-2).join('/');
let S=null, who=localStorage.getItem('team-who')||'Claude', filter='All', busy={};
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2400)}
async function post(path,body){const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json','x-team':'1'},body:JSON.stringify(body||{})});return r.json()}
async function load(fresh){try{S=await (await fetch('/api/state'+(fresh?'?fresh=1':''))).json();draw()}catch{$('#pills').innerHTML='<span class="pill"><span class="dot bad"></span>Page server stopped. Start it again.</span>'}}
function draw(){
  const s=S.status;
  $('#pills').innerHTML=
    (s.guard?'<span class="pill" title="Every push to main is checked first"><span class="dot ok"></span><b>Guard on</b></span>':'<button class="pill" id="guard-on" style="cursor:pointer"><span class="dot bad"></span><b>Guard off</b> · turn on</button>')+
    '<span class="pill" title="Version on GitHub and the number the next push must use"><span class="dot '+(s.online?'ok':'warn')+'"></span>GitHub <b>v'+esc(s.version)+'</b> · next push <b>v'+esc(s.next)+'</b></span>'+
    '<button class="pill" id="refresh" style="cursor:pointer" title="Refresh now">↻ Refresh</button>'+
    '<button class="pill" id="stop" style="cursor:pointer" title="Stop the page server (it also stops by itself 30 min after you close this window)">⏻ Stop</button>';
  // who
  if(!S.ais.includes(who))who=S.ais[0];const ais=S.ais;
  $('#t-who').innerHTML=ais.map(a=>'<button type="button" style="--c:'+col(a)+'" aria-pressed="'+(a===who)+'" data-who="'+esc(a)+'">'+av(a)+esc(a)+'</button>').join('');
  // working now
  const cl=S.claims;$('#n-now').textContent=cl.length;
  $('#now').innerHTML=cl.length?cl.map(c=>{const a=Date.parse(c.since),b=Date.parse(c.until),p=Math.min(100,Math.max(0,(Date.now()-a)/(b-a)*100));
    return '<div class="item" style="--c:'+col(c.by)+'">'+av(c.by,1)+'<div class="main"><div class="t">'+esc(c.area)+'</div><div class="m">'+esc(c.by)+' · started '+ago(a)+' · '+left(b)+(c.folder?' · <span title="'+esc(c.folder)+'">'+esc(short(c.folder))+'</span>':'')+'</div>'+
    (c.files.length?'<div class="files">'+c.files.map(f=>'<span>'+esc(f)+'</span>').join('')+'</div>':'')+'<div class="bar"><i style="width:'+p.toFixed(1)+'%"></i></div></div>'+
    '<div class="side"><button class="btn sm danger" data-end="'+esc(c.file)+'">End</button></div></div>'}).join(''):'<div class="empty">No AI is working on anything right now.</div>';
  // desks
  const ds=S.desks;$('#n-desks').textContent=ds.length;
  $('#desks').innerHTML=ds.length?ds.map(d=>{const c=S.claims.find(c=>d.claims.includes(c.file));const tags=[];
    tags.push(d.behind?'<span class="tag '+(d.behind>20?'bad':'warn')+'">'+d.behind+' behind GitHub</span>':'<span class="tag ok">Up to date</span>');
    if(d.dirty)tags.push('<span class="tag warn">'+d.dirty+' unsaved</span>');if(d.ahead)tags.push('<span class="tag warn">'+d.ahead+' not pushed</span>');
    if(d.branch)tags.push('<span class="tag">branch '+esc(d.branch)+'</span>');if(!d.mine)tags.push('<span class="tag" title="Made by another AI or tool, so the page leaves it alone">not made here</span>');
    const canRm=d.mine&&!d.dirty&&!d.ahead, k=esc(d.dir), chk=busy['c'+d.dir];
    return '<div class="item">'+(c?av(c.by,1):FOLDER)+'<div class="main"><div class="t">'+esc(d.name)+'</div><div class="m" title="'+k+'">'+(c?esc(c.by)+' · '+esc(c.area):'No claim')+' · last change '+(d.when?ago(d.when):'?')+'</div><div class="tags">'+tags.join('')+'</div>'+
    (chk&&chk.out!=null?'<details class="out" '+(chk.ok?'':'open')+'><summary>'+(chk.ok?'✓ Checks pass':'✗ Checks found problems')+'</summary><pre>'+esc(chk.out)+'</pre></details>':'')+'</div>'+
    '<div class="side"><button class="btn sm" data-open="'+k+'">Open</button><button class="btn sm" data-check="'+k+'" '+(chk&&chk.run?'disabled':'')+'>'+(chk&&chk.run?'<span class="spin"></span>':'Check')+'</button>'+
    (d.mine?'<button class="btn sm danger" data-rm="'+k+'" '+(canRm?'':'disabled title="Only when nothing is unsaved or unpushed"')+'>Remove</button>':'')+'</div></div>'}).join(''):'<div class="empty">No extra folders yet. Give a task to make one.</div>';
  // pushes
  const ps=S.pushes, count={};ps.forEach(p=>count[p.ai]=(count[p.ai]||0)+1);
  const names=['All',...Object.keys(count).sort((a,b)=>count[b]-count[a])];if(!names.includes(filter))filter='All';
  $('#filters').innerHTML=names.map(n=>'<button type="button" aria-pressed="'+(n===filter)+'" data-f="'+esc(n)+'" style="--c:'+col(n)+'">'+(n==='All'?'':'<span class="c"></span>')+esc(n)+' <span style="opacity:.6">'+(n==='All'?ps.length:count[n])+'</span></button>').join('');
  $('#pushes').innerHTML=ps.filter(p=>filter==='All'||p.ai===filter).map(p=>'<div class="push'+(p.wip?' wip':'')+'">'+av(p.ai)+'<div class="main"><div class="t" title="'+esc(p.subject)+'">'+esc(p.subject)+'</div><div class="m">'+esc(p.ai)+(p.ai==='Unknown'||!p.tagged?' · by '+esc(p.author):'')+' · '+ago(p.when)+' · <code>'+esc(p.sha)+'</code></div></div>'+
    (!p.tagged?'<select data-author="'+esc(p.author)+'" aria-label="Which AI is '+esc(p.author)+'?"><option value="">'+(p.ai==='Unknown'?'Who is this?':'Not '+esc(p.ai))+'</option>'+S.ais.map(a=>'<option'+(a===p.ai?' selected':'')+'>'+esc(a)+'</option>').join('')+'</select>':'')+'</div>').join('')||'<div class="empty">No pushes.</div>';
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.who){who=b.dataset.who;localStorage.setItem('team-who',who);draw();return}
  if(b.dataset.f){filter=b.dataset.f;draw();return}
  if(b.id==='refresh'){b.disabled=true;await load(1);toast('Up to date');return}
  if(b.id==='stop'){await post('/api/stop');document.body.innerHTML='<div class="wrap"><div class="card" style="max-width:460px;margin:80px auto;text-align:center"><h2 style="justify-content:center">AI Team page stopped</h2><p class="hint">Open it again with AI Team.cmd. You can close this window.</p></div></div>';return}
  if(b.id==='guard-on'){await post('/api/guard');await load();toast('Push guard is on');return}
  if(b.dataset.end){if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Sure?';setTimeout(()=>{b.classList.remove('sure');b.textContent='End'},3000);return}
    await post('/api/claim/end',{file:b.dataset.end});await load();toast('Claim ended');return}
  if(b.dataset.open){const r=await post('/api/desk/open',{dir:b.dataset.open});toast(r.error||'Opened in File Explorer');return}
  if(b.dataset.check){const d=b.dataset.check;busy['c'+d]={run:1};draw();const r=await post('/api/desk/check',{dir:d});busy['c'+d]={ok:r.ok,out:r.out||r.error||''};draw();toast(r.ok?'All checks pass':'Checks found problems');return}
  if(b.dataset.rm){if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Sure?';setTimeout(()=>{b.classList.remove('sure');b.textContent='Remove'},3000);return}
    b.disabled=true;b.innerHTML='<span class="spin"></span> Removing';const r=await post('/api/desk/remove',{dir:b.dataset.rm});await load();toast(r.error||'Folder removed');return}
  if(b.dataset.copy!=null){const t=$('#t-prompt').textContent;try{await navigator.clipboard.writeText(t)}catch{const r=document.createRange();r.selectNodeContents($('#t-prompt'));getSelection().removeAllRanges();getSelection().addRange(r);document.execCommand('copy')}toast('Prompt copied. Paste it into '+(b.dataset.copy||'the AI'));return}
});
document.addEventListener('change',async e=>{const s=e.target.closest('select[data-author]');if(!s)return;await post('/api/author',{author:s.dataset.author,ai:s.value});await load();toast(s.value?s.dataset.author+' is now shown as '+s.value:'Cleared')});
$('#task').addEventListener('submit',async e=>{
  e.preventDefault();const msg=$('#t-msg'),go=$('#t-go'),by=who;
  msg.className='msg';if(!by){msg.className='msg bad';msg.textContent='Type the AI name.';return}
  go.disabled=true;go.innerHTML='<span class="spin"></span> Making the folder…';msg.textContent='';
  try{const r=await post('/api/task',{task:$('#t-text').value,by,files:$('#t-files').value,hours:$('#t-hours').value});
    if(r.clash){msg.className='msg bad';msg.innerHTML='Another AI already holds this: '+r.clash.map(c=>esc(c.by)+' · '+esc(c.area)).join('; ')+'. Pick other files or end that claim.'}
    else if(r.error){msg.className='msg bad';msg.textContent=r.error}
    else{$('#t-out').innerHTML='<div class="result"><h3>Ready for '+esc(by)+'</h3><div class="msg">Folder: '+esc(r.dir)+'</div><pre id="t-prompt">'+esc(r.prompt)+'</pre><div class="actions"><button class="btn pri" data-copy="'+esc(by)+'">Copy prompt</button><button class="btn" data-open="'+esc(r.dir)+'">Open folder</button></div></div>';
      $('#t-text').value='';$('#t-files').value='';await load();toast('Folder and claim made for '+by)}
  }catch{msg.className='msg bad';msg.textContent='The page server did not answer.'}
  go.disabled=false;go.textContent='Create folder and claim';
});
load();setInterval(()=>{if(!document.hidden)load();else fetch('/api/ping').catch(()=>{})},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
</script></body></html>`;

server.on('error', e => {
  if (e.code === 'EADDRINUSE') { console.log(`Already running. Opening the window: http://127.0.0.1:${PORT}`); openWindow(`http://127.0.0.1:${PORT}`); setTimeout(() => process.exit(0), 500); return; }
  console.error(String(e)); process.exit(1);
});
server.listen(PORT, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${PORT}`;
  console.log(`AI Team page: ${url}\nIt stops by itself 30 min after you close the page window.`);
  openWindow(url);
});
