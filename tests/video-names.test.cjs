const test = require('node:test'), assert = require('node:assert'), { read, label, safe } = require('../frontend/js/video-shrink.js');
const names = (...files) => label(files.map(f => typeof f === 'string' ? { ...read(f, 'My Folder'), height: 0 } : { ...read(f[0], 'My Folder'), height: f[1] })).map(x => x.name);
test('episodes get leading zeros and sort in order', () => assert.deepEqual(names('Blue Sky Ep 10.mp4', 'Blue Sky Ep 2.mp4', 'Blue Sky Ep 1.webm'), ['Blue Sky - Episode 01', 'Blue Sky - Episode 02', 'Blue Sky - Episode 10']));
test('two sizes of one episode stay apart', () => assert.deepEqual(names(['Blue Sky - 01 [1080p].mp4', 1080], ['Blue Sky - 01 [720p].mp4', 720], ['Blue Sky - 02 [720p].mp4', 720]), ['Blue Sky - Episode 01 - 720p', 'Blue Sky - Episode 01 - 1080p', 'Blue Sky - Episode 02']));
test('dots, dashes and release words are cleaned', () => {
  assert.deepEqual(names('[Group] Blue_Sky_-_03_(1080p)_[x265].mp4'), ['Blue Sky - Episode 03']);
  assert.deepEqual(names('Blue.Sky.S02E05.1080p.WEB-DL.x264.mp4'), ['Blue Sky - Season 02 Episode 05']);
  assert.deepEqual(names('blue-sky-episode-4-720p.mp4'), ['Blue Sky - Episode 04']);
  assert.deepEqual(names('Blue Sky Part 2.mp4'), ['Blue Sky - Part 02']);
});
test('titles keep their own numbers and episode names', () => {
  assert.deepEqual(names('Summer 2024.mp4'), ['Summer 2024']);
  assert.deepEqual(names('Blue Sky - 07 - The Storm.mp4'), ['Blue Sky - Episode 07 - The Storm']);
  assert.deepEqual(names('03.mp4'), ['My Folder - Episode 03']);
});
test('over 99 episodes get three digits', () => assert.deepEqual(names('A Show Ep 7.mp4', 'A Show Ep 112.mp4'), ['A Show - Episode 007', 'A Show - Episode 112']));
test('names are safe for Windows', () => { assert.equal(safe('What: is/this?'), 'What is this'); assert.equal(safe('...'), 'Video'); });
