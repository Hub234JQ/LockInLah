// CI guard for index.html's inline scripts.
//
// 1) Parse-check: every inline <script> must compile (node --check can't read
//    inline HTML scripts, so we extract and compile with the vm module).
// 2) Mojibake guard: a UTF-8 -> Latin-1 round-trip once corrupted a CJK
//    character-class regex (e.g. "/[\u3041-\u3096]/" turned into garbage bytes),
//    giving "Range out of order in character class" and stopping the whole page
//    from booting. We scan for character-class regexes "/[ ... ]/" that contain
//    Latin-1-range bytes (the mojibake signature) and compile each one; a real
//    corruption fails to compile and fails CI.
//
// Everything reads as UTF-8 in-process, so no encoding round-trip can mask it.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const file = new URL('../index.html', import.meta.url);
const html = readFileSync(file, 'utf8');

const scriptRx = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;
// a /[ ... ]/ character-class regex literal, flags optional
const charClassRx = /\/\[(?:\\.|[^\]\\\n])*\]\/[a-z]*/g;

let m, n = 0, failed = 0;
while ((m = scriptRx.exec(html))) {
  n++;
  const code = m[1];
  if (!code.trim()) continue;

  // (1) parse
  try {
    new vm.Script(code, { filename: `index.html#inline-script-${n}` });
  } catch (e) {
    failed++;
    console.error(`\u2717 inline script #${n} failed to parse: ${e.message}`);
  }

  // (2) compile every character-class regex that carries non-ASCII bytes
  let r;
  while ((r = charClassRx.exec(code))) {
    const lit = r[0];
    if (!/[\u0080-\uFFFF]/.test(lit)) continue; // ASCII-only classes can't be mojibake
    try {
      // eval the literal so an invalid pattern throws, as the browser would at boot
      new Function(`return ${lit};`)();
    } catch (e) {
      failed++;
      const shown = lit.length > 70 ? lit.slice(0, 70) + '\u2026' : lit;
      console.error(`\u2717 inline script #${n} has a broken regex ${shown}: ${e.message}`);
    }
  }
}

// (3) a bad merge once put the page live twice with conflict markers in it, and
//     index.html and sw.js with different version numbers keep the update popup coming back
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
for (const [name, text] of [['index.html', html], ['sw.js', sw]]) {
  if (/^(<{7}|>{7}) /m.test(text)) { failed++; console.error(`\u2717 ${name} still has merge conflict markers`); }
}
if ((html.match(/const APP_SHELL_VERSION=\d/g) || []).length !== 1) { failed++; console.error('\u2717 index.html must hold the page once'); }
const pageVersion = html.match(/const APP_SHELL_VERSION=(\d+)/)?.[1], cacheVersion = sw.match(/app-shell-v(\d+)/)?.[1];
if (pageVersion !== cacheVersion) { failed++; console.error(`\u2717 APP_SHELL_VERSION is ${pageVersion} but sw.js is v${cacheVersion}`); }

if (failed) {
  console.error(`\nindex.html: ${failed} problem(s) found. Likely a UTF-8 encoding corruption \u2014 re-save the file as UTF-8.`);
  process.exit(1);
}
console.log(`index.html: ${n} inline script(s) parse OK and all non-ASCII regexes compile.`);
