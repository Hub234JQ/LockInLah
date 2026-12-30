const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
/* "can you wave?" must make Revi move, but normal questions must not */
const src = fs.readFileSync(path.join(__dirname, '../frontend/js/noema.js'), 'utf8');
const pick = name => { const i = src.indexOf('  const ' + name + ' = '); return src.slice(i, src.indexOf('\n', i)); };
const fn = src.slice(src.indexOf('  function moveOf(q) {'), src.indexOf('  /* what she looks like'));
const moveOf = new Function(pick('MOVES') + '\n' + fn + '\nreturn moveOf;')();
test('move requests are understood', () => {
  for (const [q, want] of [['can you wave?', 'wave'], ['Wave at me', 'wave'], ['please dance', 'dance'], ['can you do a little dance for me', 'dance'], ['nod', 'nod'], ['shake your head', 'shake'], ['Revi, bow', 'bow'], ['turn around', 'spin'], ['smile', 'happy'], ['say hi', 'wave']]) assert.equal(moveOf(q), want, q);
});
test('questions about moves are not commands', () => {
  for (const q of ['what is a sine wave', 'how do I dance salsa', 'explain the heart', 'wave function collapse in quantum physics', 'who invented the bow and arrow']) assert.equal(moveOf(q), null, q);
});
test('"what do you look like" is not a web picture search', () => {
  const i = src.indexOf('  function pictureOf(q) {'), body = src.slice(i, src.indexOf('  function closePicture'));
  const S = { subject: '' }, pictureOf = new Function('S', body + '\nreturn pictureOf;')(S);
  assert.equal(pictureOf('what do you look like?'), null);
  assert.equal(pictureOf('Revi, what does revi look like'), null);
  assert.ok(pictureOf('what does a koala look like'));
});
