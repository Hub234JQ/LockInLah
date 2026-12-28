// The AI team setup (docs/AI-TEAM.md): every AI tool's own instruction file points to the one rulebook,
// and the push guard in tools/team.mjs keeps working.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const POINTERS = ['CLAUDE.md', 'GEMINI.md', '.agent/rules/ai-team.md', '.kiro/steering/ai-team.md', '.cursor/rules/ai-team.mdc',
  '.windsurf/rules/ai-team.md', '.github/copilot-instructions.md', '.clinerules'];

test('each AI tool file points to docs/AI-TEAM.md', () => {
  for (const f of POINTERS) {
    const t = read(f);
    assert.match(t, /docs\/AI-TEAM\.md/, `${f} must point to docs/AI-TEAM.md`);
    assert.match(t, /tools\/team\.mjs start/, `${f} must say to run the start step`);
  }
  assert.match(read('.kiro/steering/ai-team.md'), /^---\ninclusion: always\n---/);
  assert.match(read('.cursor/rules/ai-team.mdc'), /alwaysApply: true/);
});

test('every guard test named in the rulebook exists', () => {
  const doc = read('docs/AI-TEAM.md');
  const named = [...doc.matchAll(/`([\w-]+\.(?:test\.cjs|test\.js|mjs))`/g)].map(m => m[1]).filter(n => n !== 'team.mjs' && n !== 'site.mjs');
  assert.ok(named.length >= 3);
  for (const n of named) assert.ok(fs.existsSync(path.join(root, 'tests', n)), `tests/${n} is named in docs/AI-TEAM.md but missing`);
});

test('team tool: claims overlap by file or folder, versions are read from both files', async () => {
  const team = await import('../tools/team.mjs');
  assert.ok(team.overlaps('frontend/js/', 'frontend/js/noema.js'));
  assert.ok(team.overlaps('sw.js', 'sw.js'));
  assert.ok(!team.overlaps('frontend/js/a.js', 'frontend/js/ab.js'));
  const v = team.versionsAt('x', f => f === 'sw.js' ? "const CACHE = 'revision-quiz-app-shell-v12';" : 'const APP_SHELL_VERSION=12; //');
  assert.deepStrictEqual(v, { notice: 12, sw: 12 });
  assert.ok(team.SITE_PATHS.includes('frontend/') && team.PRIVATE_PATHS.includes('AGENTS.md'));
  assert.strictEqual(team.detectAI('x', 'v1: y\n\nAI: Kiro'), 'Kiro');
  assert.strictEqual(team.detectAI('x', 'Co-Authored-By: Claude Opus <a@b>'), 'Claude');
  assert.strictEqual(team.detectAI('x', 'made with Gemini CLI'), 'Gemini');
  assert.strictEqual(team.detectAI('x', 'Antigravity agent'), 'Antigravity');
  assert.strictEqual(team.detectAI('x', ''), 'Unknown');
  assert.ok(team.AIS.includes('Gemini') && team.AIS.includes('Antigravity'));
  assert.deepStrictEqual(team.splitFiles(' a.js, .\\b\\c/ \n'), ['a.js', 'b/c/']);
});
