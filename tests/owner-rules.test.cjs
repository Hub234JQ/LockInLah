// Owner rules that other AIs have undone before. Each test names the rule; if one fails, put the owner's choice back.
// New lasting owner rule? Add a test here and a line in docs/AI-TEAM.md ("Owner rules that have a guard test").
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const git = args => { try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };

test('no text cursor on text that cannot be edited (owner rule, 10 Dec 2026)', () => {
  const css = read('frontend/css/shared/base.css');
  assert.match(css, /html\{caret-color:transparent\}/);
  assert.match(css, /input,textarea,select,\[contenteditable\][^{]*\{caret-color:auto\}/);
});

test('private notes are never committed', t => {
  const tracked = git(['ls-files']);
  if (tracked === null) return t.skip('git not available');
  const files = tracked.split('\n');
  for (const p of ['AGENTS.md', 'TRACKER-NOTES.md', '.claude/launch.json', 'local-stores.patch'])
    assert.ok(!files.includes(p), `${p} must stay out of git`);
  assert.ok(!files.some(f => f.startsWith('docs/handover/')), 'docs/handover/ must stay out of git');
});

test('index.html is stored with LF line ends', t => {
  const eol = git(['ls-files', '--eol', 'index.html']);
  if (!eol) return t.skip('git not available');
  assert.match(eol, /^i\/lf\b/, 'commit index.html with LF only: ' + eol.trim());
});

test('page and service worker versions match', () => {
  const page = read('frontend/pages/shared/update-notice.js').match(/const APP_SHELL_VERSION=(\d+)/)[1];
  const sw = read('sw.js').match(/app-shell-v(\d+)/)[1];
  assert.strictEqual(page, sw, 'raise APP_SHELL_VERSION and sw.js together');
});
