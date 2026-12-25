/* Every name the page uses must exist where it is used. A `const` made inside a block and used after it is only found when that button is pressed:
   that is how the Phone Mic stopped working on every phone. This reads the page's own script and reports such names. */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '..');
test('every name used in the page script exists where it is used', () => {
  const out = execFileSync(process.execPath, ['--expose-internals', '--no-warnings', path.join(__dirname, 'names-exist.cjs'), root], { encoding: 'utf8', maxBuffer: 1e8 });
  assert.deepEqual(JSON.parse(out), []);
});
