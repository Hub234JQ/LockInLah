#!/usr/bin/env node
/* AI team helper: lets Claude, ChatGPT/Codex, Antigravity, Kiro and any other AI work on LockInLah
   at the same time without undoing each other. Rules: docs/AI-TEAM.md.

     node tools/team.mjs desk "<task>"             make your own folder (git worktree of origin/main) for one task
     node tools/team.mjs start                     before work: get the hook, see claims, how far behind, next version
     node tools/team.mjs claim "<area>" --by <AI> [--files a,b/] [--hours 4] [--note "..."]
     node tools/team.mjs done "<area>" --by <AI>   remove your claim when pushed
     node tools/team.mjs list                      active claims
     node tools/team.mjs check                     run every push check on HEAD now (nothing is pushed)
     node tools/team.mjs install                   put the pre-push guard in .git/hooks (once per laptop)

   Claims live in <git common dir>/lil-team/claims, one file each. Every worktree and every AI on this laptop sees
   them at once, nothing is committed, so claims never cause merge conflicts. They expire by themselves. */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, copyFileSync, mkdtempSync, chmodSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const git = (args, opt = {}) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', opt.quiet ? 'ignore' : 'pipe'], ...opt }).replace(/\n$/, '');
const tryGit = (args, opt) => { try { return git(args, { quiet: true, ...opt }); } catch { return null; } };
const TOP = tryGit(['rev-parse', '--show-toplevel']);
if (!TOP) { console.error('Run this inside the LockInLah git folder.'); process.exit(1); }
const COMMON = resolve(TOP, git(['rev-parse', '--git-common-dir']));
const HOME = join(COMMON, 'lil-team'), CLAIMS = join(HOME, 'claims');

/* ---------- shared facts (tests/ai-team.test.cjs reads these too) ---------- */
export const SITE_PATHS = ['index.html', 'sw.js', 'frontend/', 'assets/', 'icons/', 'manifest.webmanifest', 'privacy.html', 'projects/'];
export const PRIVATE_PATHS = ['AGENTS.md', 'TRACKER-NOTES.md', 'docs/handover/', '.claude/launch.json', 'local-stores.patch', 'docs/OVERNIGHT.md', 'docs/MY_NOTES.md'];
const GENERATED = ['index.html', 'frontend/.sync.json', 'frontend/order.txt', 'sw.js', 'frontend/pages/shared/update-notice.js'];
const RECENT_DAYS = 4, REMOVE_LIMIT = 25;
const isSite = f => SITE_PATHS.some(p => p.endsWith('/') ? f.startsWith(p) : f === p);
const isPrivate = f => PRIVATE_PATHS.some(p => p.endsWith('/') ? f.startsWith(p) : f === p);

/* Which AI is running this? --by wins, then LIL_AGENT, then what the tool's own shell tells us. */
export function whoAmI(argBy) {
  const e = process.env;
  if (argBy) return argBy;
  if (e.LIL_AGENT) return e.LIL_AGENT;
  if (e.CLAUDECODE || e.CLAUDE_CODE_ENTRYPOINT) return 'Claude';
  if (Object.keys(e).some(k => k.startsWith('CODEX_'))) return 'Codex';
  if (Object.keys(e).some(k => /^KIRO/.test(k)) || /kiro/i.test(e.TERM_PROGRAM || '')) return 'Kiro';
  if (Object.keys(e).some(k => /^ANTIGRAVITY/.test(k)) || /antigravity/i.test(e.TERM_PROGRAM || '')) return 'Antigravity';
  if (/cursor/i.test(e.TERM_PROGRAM || '')) return 'Cursor';
  return '';
}

/* ---------- claims ---------- */
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'claim';
function claims({ keepOld = false } = {}) {
  if (!existsSync(CLAIMS)) return [];
  const now = Date.now(), out = [];
  for (const f of readdirSync(CLAIMS)) {
    if (!f.endsWith('.json')) continue;
    let c; try { c = JSON.parse(readFileSync(join(CLAIMS, f), 'utf8')); } catch { continue; }
    c.file = f;
    if (!keepOld && Date.parse(c.until) < now) { rmSync(join(CLAIMS, f), { force: true }); continue; }
    out.push(c);
  }
  return out.sort((a, b) => a.since.localeCompare(b.since));
}
export const overlaps = (a, b) => a === b || (a.endsWith('/') && b.startsWith(a)) || (b.endsWith('/') && a.startsWith(b));
const ago = t => { const m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 60 ? m + ' min' : Math.round(m / 6) / 10 + ' h'; };
const showClaim = c => `  ${c.by.padEnd(12)} ${c.area}${c.files.length ? '  [' + c.files.join(', ') + ']' : ''}  (${ago(c.since)} ago, ends in ${Math.max(0, Math.round((Date.parse(c.until) - Date.now()) / 60000))} min)${c.note ? '  ' + c.note : ''}`;

function opts(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a.startsWith('--')) { const k = a.slice(2); o[k] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true; } else o._.push(a); }
  return o;
}

function claim(o) {
  const area = o._[0], by = whoAmI(o.by);
  if (!area || !by) { console.error('Use: node tools/team.mjs claim "<area>" --by <your AI name> [--files a.js,folder/] [--hours 4]'); return 1; }
  const files = String(o.files || '').split(',').map(s => s.trim().replace(/\\/g, '/')).filter(Boolean);
  const hours = Math.min(12, Math.max(0.5, Number(o.hours) || 4));
  const clash = claims().filter(c => c.by.toLowerCase() !== by.toLowerCase() && (slug(c.area) === slug(area) || c.files.some(f => files.some(g => overlaps(f, g)))));
  if (clash.length) { console.error(`Already claimed by another AI. Pick other work, or wait until it ends:\n${clash.map(showClaim).join('\n')}`); return 2; }
  mkdirSync(CLAIMS, { recursive: true });
  const now = new Date(), c = { area, by, files, note: o.note && o.note !== true ? String(o.note) : '', since: now.toISOString(), until: new Date(+now + hours * 3600e3).toISOString(), folder: TOP };
  writeFileSync(join(CLAIMS, `${slug(by)}--${slug(area)}.json`), JSON.stringify(c, null, 1));
  console.log(`Claimed for ${hours} h:\n${showClaim(c)}\nRun "node tools/team.mjs done \\"${area}\\" --by ${by}" after your push.`);
  return 0;
}
function done(o) {
  const area = o._[0], by = whoAmI(o.by);
  const mine = claims({ keepOld: true }).filter(c => (!by || c.by.toLowerCase() === by.toLowerCase()) && (!area || slug(c.area) === slug(area)));
  if (!mine.length) { console.log('No claim of yours matches.'); return 0; }
  for (const c of mine) rmSync(join(CLAIMS, c.file), { force: true });
  console.log(`Removed ${mine.length} claim(s).`); return 0;
}
function list() {
  const c = claims();
  console.log(c.length ? `Active claims (do not edit these files unless the claim is yours):\n${c.map(showClaim).join('\n')}` : 'No active claims.');
  return 0;
}

/* ---------- version ---------- */
const show = (rev, f) => tryGit(['show', `${rev}:${f}`]);
export function versionsAt(rev, read = f => show(rev, f)) {
  const n = read('frontend/pages/shared/update-notice.js')?.match(/const APP_SHELL_VERSION=(\d+)/)?.[1];
  const s = read('sw.js')?.match(/app-shell-v(\d+)/)?.[1];
  return { notice: n ? +n : null, sw: s ? +s : null };
}

/* ---------- the push checks ---------- */
function fetchMain() { return tryGit(['fetch', '--quiet', 'origin', 'main']) !== null; }

/* Lines that the push takes away from origin/main and that another commit added in the last few days.
   A line that comes back somewhere else in the same file (moved or re-indented) does not count. */
export function removedRecentLines(base, tip) {
  const out = [], since = new Date(Date.now() - RECENT_DAYS * 864e5).toISOString();
  const files = git(['diff', '--name-only', '--diff-filter=MD', base, tip]).split('\n').filter(f => f && !GENERATED.includes(f) && !/\.(min\.js|json|lock|png|jpe?g|webp|gif|mp3|ogg|webm|mp4|woff2?|exe|pdf)$/i.test(f));
  for (const f of files) {
    const diff = git(['diff', '-U0', '--no-color', base, tip, '--', f]);
    const added = new Set(), ranges = [];
    for (const l of diff.split('\n')) {
      const h = l.match(/^@@ -(\d+)(?:,(\d+))? /); if (h) { const n = h[2] === undefined ? 1 : +h[2]; if (n) ranges.push([+h[1], +h[1] + n - 1]); continue; }
      if (l.startsWith('+') && !l.startsWith('+++')) added.add(l.slice(1).trim());
    }
    for (const [a, b] of ranges) {
      const blame = tryGit(['blame', '--line-porcelain', '-w', `--since=${since}`, '-L', `${a},${b}`, base, '--', f]);
      if (!blame) continue;
      let sha = '', boundary = false, summary = '';
      for (const l of blame.split('\n')) {
        if (/^[0-9a-f]{40} /.test(l)) { sha = l.slice(0, 40); boundary = false; summary = ''; }
        else if (l === 'boundary') boundary = true;
        else if (l.startsWith('summary ')) summary = l.slice(8);
        else if (l.startsWith('\t')) {
          const text = l.slice(1).trim();
          if (!boundary && text.length > 3 && !added.has(text)) out.push({ file: f, text, sha: sha.slice(0, 7), summary });
        }
      }
    }
  }
  return out;
}

const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_(DIR|INDEX_FILE|WORK_TREE|PREFIX)$/.test(k)));
function runIn(dir, cmd, args) { const r = spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 26, env: cleanEnv() }); return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') }; }
function failingTests(out) { return [...new Set([...out.matchAll(/^\s*not ok \d+ - (.+)$/gm)].map(m => m[1].trim()))].slice(0, 15); }
const TESTS = ['--test', '--test-reporter=tap'];
function withCheckout(rev, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'lil-team-'));
  try { git(['worktree', 'add', '--detach', '--quiet', dir, rev]); return fn(dir); }
  finally { tryGit(['worktree', 'remove', '--force', dir]); rmSync(dir, { recursive: true, force: true }); }
}

/* Returns a list of problems (empty = safe to push). */
export function checkPush(tip, { agent = whoAmI(), fetch = true } = {}) {
  const bad = [], warn = [];
  if (fetch && !fetchMain()) warn.push('Could not reach GitHub, so this used the last copy of origin/main it had.');
  const base = 'origin/main';
  if (!tryGit(['rev-parse', '--verify', base])) return { bad: ['origin/main is unknown. Run: git fetch origin'], warn };
  if (tryGit(['merge-base', '--is-ancestor', base, tip]) === null)
    bad.push('You are behind origin/main. Another AI pushed first. Run: git fetch origin && git merge origin/main, fix anything, raise the version again, then push.');
  const changed = git(['diff', '--name-only', base, tip]).split('\n').filter(Boolean);
  if (!changed.length) return { bad, warn };
  const msgs = tryGit(['log', '--format=%B', `${base}..${tip}`]) || '';

  // private files and secrets
  const priv = changed.filter(isPrivate).filter(f => show(tip, f) !== null);
  if (priv.length) bad.push(`These are private and must never be pushed: ${priv.join(', ')}. Run: git rm --cached <file>`);
  const addedText = tryGit(['diff', '-U0', '--no-color', base, tip, '--', '.', ':!*.min.js']) || '';
  const addedLines = addedText.split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++'));
  const keyRx = /\b(AIza[0-9A-Za-z_-]{35}|sk-(?:ant-|or-v1-|proj-)?[0-9A-Za-z_-]{24,}|ghp_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{40,}|xox[bp]-[0-9A-Za-z-]{20,}|AKIA[0-9A-Z]{16})\b/;
  // a key that is already on origin/main (e.g. the public Firebase web key) is not new
  const keys = addedLines.filter(l => { const k = l.match(keyRx)?.[1]; return k && !(tryGit(['grep', '-F', '-l', k, base, '--']) || '').trim(); });
  if (keys.length) bad.push(`Looks like an API key in the push (${keys.length} line(s)). Remove it; keys stay in the user's browser.`);
  const mails = addedLines.filter(l => /[A-Za-z0-9._%+-]{4,}@(?:gmail|hotmail|outlook|yahoo|icloud)\.com/.test(l) && !/example|•/.test(l));
  if (mails.length) warn.push(`${mails.length} added line(s) hold a full email address. Make sure none is a real person's.`);

  // broken files
  for (const f of changed) {
    const t = show(tip, f); if (t === null || /\.(png|jpe?g|webp|gif|mp3|ogg|webm|mp4|woff2?|exe|pdf|zip|glb|vrm|wasm)$/i.test(f)) continue;
    if (/^(<{7}|>{7}) /m.test(t)) bad.push(`${f} still has merge conflict markers (<<<<<<< ======= >>>>>>>).`);
  }
  const page = show(tip, 'index.html');
  if (page && page.includes('\r\n')) bad.push('index.html is committed with CRLF line ends. Commit it with LF only (git add --renormalize index.html).');

  // version: exactly +1 when the site changed
  const vo = versionsAt(base), vt = versionsAt(tip), site = changed.some(isSite);
  if (vt.notice !== vt.sw) bad.push(`APP_SHELL_VERSION is ${vt.notice} but sw.js is app-shell-v${vt.sw}. They must match.`);
  else if (vo.notice != null) {
    const want = vo.notice + 1;
    if (site && vt.notice !== want) bad.push(`Version must be exactly ${want} (origin/main is ${vo.notice}, yours is ${vt.notice}). Set it in frontend/pages/shared/update-notice.js and sw.js, run node tools/site.mjs sync, commit.`);
    if (!site && vt.notice !== vo.notice && vt.notice !== want) bad.push(`Version is ${vt.notice}; origin/main is ${vo.notice}. Use ${vo.notice} (no site change) or ${want}.`);
  }

  // claims held by another AI
  const me = (agent || '').toLowerCase();
  const others = claims().filter(c => me ? c.by.toLowerCase() !== me : resolve(c.folder || '') !== resolve(TOP));
  for (const c of others) {
    const hit = changed.filter(f => c.files.some(g => overlaps(g, f)));
    if (hit.length) bad.push(`${c.by} has claimed ${hit.join(', ')} ("${c.area}", ${ago(c.since)} ago). Leave those files alone, or ask the owner. ${me ? '' : 'If this claim is yours, set LIL_AGENT to your name.'}`);
  }

  // removing other AIs' recent work without saying so
  if (tryGit(['merge-base', '--is-ancestor', base, tip]) !== null) {
    const gone = removedRecentLines(base, tip);
    if (gone.length > REMOVE_LIMIT && !/^Removes: .{8,}/m.test(msgs)) {
      const by = {}; for (const g of gone) (by[g.file] ||= new Set()).add(g.summary.slice(0, 60));
      bad.push(`This push deletes ${gone.length} lines that other pushes added in the last ${RECENT_DAYS} days:\n` +
        Object.entries(by).slice(0, 10).map(([f, s]) => `     ${f}  (from: ${[...s].slice(0, 2).join(' | ')})`).join('\n') +
        `\n   If that is a bad merge, take their lines back (git checkout origin/main -- <file>, then redo your change).\n   If you really mean it (owner asked), add a line "Removes: <what and why>" to your commit message.`);
    } else if (gone.length) warn.push(`${gone.length} recent line(s) from other pushes are removed. Fine if you meant it.`);
  }

  // the tests, in a clean copy of exactly what is being pushed
  if (!bad.length) {
    withCheckout(tip, dir => {
      const sync = runIn(dir, process.execPath, ['tools/site.mjs', 'check']);
      if (!sync.ok || /Newer in|BOTH places/.test(sync.out)) bad.push(`index.html and frontend/ are out of step. Run: node tools/site.mjs sync, then commit.\n   ${sync.out.trim().split('\n').join('\n   ')}`);
      const page = runIn(dir, process.execPath, ['tests/check-index-html.mjs']);
      if (!page.ok) bad.push(`tests/check-index-html.mjs failed:\n   ${page.out.trim().split('\n').slice(-6).join('\n   ')}`);
      const t = runIn(join(dir, 'tests'), process.execPath, TESTS);
      if (!t.ok) {
        const fails = failingTests(t.out);
        // a test that already fails on origin/main is not this push's fault
        const before = withCheckout(base, d2 => failingTests(runIn(join(d2, 'tests'), process.execPath, TESTS).out));
        const fresh = fails.filter(f => !before.includes(f));
        if (fresh.length || !fails.length) bad.push(`Tests fail (cd tests && node --test):\n   ${(fresh.length ? fresh : t.out.trim().split('\n').slice(-8)).join('\n   ')}`);
        else warn.push(`Tests that already failed on origin/main still fail: ${fails.join('; ')}`);
      }
    });
  }
  return { bad, warn };
}

function report({ bad, warn }, okText) {
  for (const w of warn) console.log(`! ${w}`);
  if (bad.length) { console.error(`\nAI team guard stopped this push (docs/AI-TEAM.md):\n${bad.map(b => ' - ' + b).join('\n')}\n`); return 1; }
  console.log(okText); return 0;
}

/* git calls this with "<remote> <url>" and lines "<local ref> <local sha> <remote ref> <remote sha>" on stdin */
function prePush() {
  const lines = readFileSync(0, 'utf8').split('\n').filter(Boolean);
  let code = 0;
  for (const l of lines) {
    const [, sha, ref] = l.split(' ');
    if (ref !== 'refs/heads/main') continue;
    if (/^0+$/.test(sha)) { console.error('Deleting main is not allowed.'); return 1; }
    code |= report(checkPush(sha), 'AI team guard: push to main looks safe.');
  }
  return code;
}

/* ---------- install / start ---------- */
const HOOK = `#!/bin/sh
# LockInLah AI team guard (installed by node tools/team.mjs install). Rules: docs/AI-TEAM.md
top=$(git rev-parse --show-toplevel)
tool="$top/tools/team.mjs"
[ -f "$tool" ] || tool="$(git rev-parse --git-common-dir)/lil-team/team.mjs"
exec node "$tool" pre-push "$@"
`;
function hookPath() { const p = tryGit(['config', 'core.hooksPath']); return join(p ? resolve(TOP, p) : join(COMMON, 'hooks'), 'pre-push'); }
function install(quiet) {
  const h = hookPath(); mkdirSync(HOME, { recursive: true });
  copyFileSync(fileURLToPath(import.meta.url), join(HOME, 'team.mjs'));
  if (existsSync(h) && !readFileSync(h, 'utf8').includes('LockInLah AI team guard')) writeFileSync(h + '.before-ai-team', readFileSync(h));
  writeFileSync(h, HOOK); try { chmodSync(h, 0o755); } catch {}
  if (!quiet) console.log(`Guard installed: ${h}\nEvery git push to main from this laptop (any AI, any worktree) now runs the checks.`);
  return 0;
}
function start(o) {
  if (!existsSync(hookPath()) || !readFileSync(hookPath(), 'utf8').includes('LockInLah AI team guard')) { install(true); console.log('Installed the push guard (first time on this laptop).'); }
  else copyFileSync(fileURLToPath(import.meta.url), join(HOME, 'team.mjs'));
  const ok = fetchMain();
  const behind = tryGit(['rev-list', '--count', 'HEAD..origin/main']) || '?', ahead = tryGit(['rev-list', '--count', 'origin/main..HEAD']) || '?';
  const v = versionsAt('origin/main');
  const dirty = (tryGit(['status', '--porcelain', '--untracked-files=no']) || '').split('\n').filter(Boolean).length;
  console.log(`${ok ? '' : '(offline) '}This folder: ${TOP}\n  ${behind} commit(s) behind origin/main, ${ahead} ahead, ${dirty} changed file(s).` +
    (behind !== '0' ? '\n  Get up to date before you edit: git fetch origin && git merge origin/main (or work in a fresh worktree of origin/main).' : '') +
    `\n  origin/main is v${v.notice}. Your push must be v${v.notice + 1} (re-check just before pushing).`);
  list();
  const me = whoAmI(o.by);
  console.log(`\nNext: node tools/team.mjs claim "<what you will change>" --by ${me || '<your AI name>'} --files <files or folders/>\nRules: docs/AI-TEAM.md`);
  return 0;
}

/* Each AI gets its own folder per task, so two AIs never edit the same working files at the same time. */
function desk(o) {
  const task = o._[0]; if (!task) { console.error('Use: node tools/team.mjs desk "<task>" [--by <AI>]'); return 1; }
  fetchMain();
  const name = slug((whoAmI(o.by) || 'ai') + '-' + task), dir = join(resolve(COMMON, '..', '..'), '.worktrees', name);
  if (existsSync(dir)) { console.log(`Already there: ${dir}\nGo in and run: git fetch origin && git merge origin/main`); return 0; }
  mkdirSync(join(dir, '..'), { recursive: true });
  git(['worktree', 'add', '--detach', '--quiet', dir, 'origin/main']);
  console.log(`Your desk for "${task}": ${dir}\nIt starts at the newest origin/main. Work and commit there, then push with: git push origin HEAD:main\nWhen it is pushed: git worktree remove "${dir}"`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...rest] = process.argv.slice(2), o = opts(rest);
  const run = { start, desk, claim, done, list, install: () => install(false), 'pre-push': prePush,
    check: () => report(checkPush(git(['rev-parse', 'HEAD'])), 'All push checks pass for HEAD.') }[cmd];
  if (!run) { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 12).join('\n').replace(/^\/\* ?|\*\/$/gm, '')); process.exit(1); }
  process.exitCode = run(o);
}
