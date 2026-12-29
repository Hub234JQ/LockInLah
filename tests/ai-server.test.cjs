const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const code = fs.readFileSync(require.resolve('../frontend/js/ai-server.js'),'utf8');
function setup() {
  const noop = () => {};
  const window = { addEventListener: noop, dispatchEvent: noop };
  const state = { now: 100000, calls: 0, ok: true };
  vm.runInNewContext(code, { window, navigator:{userAgent:'Windows'}, location:{protocol:'file:'},
    document:{addEventListener:noop,getElementById:noop,querySelectorAll:()=>[]},
    Event, CustomEvent, AbortSignal, Date:{now:()=>state.now},
    fetch:async()=>{ state.calls++; return {ok:state.ok}; } });
  return {window,state,server:window.aiServer};
}
const {test} = require('node:test');
test('chat shares pending local checks and expires a successful check after 15 seconds', async () => {
  const {state,server} = setup();
  assert.deepEqual(await Promise.all([server.check(),server.check()]), [true,true]);
  state.now += 14999;
  assert.equal(await server.check(),true);
  assert.equal(state.calls,1);
  state.now++;
  state.ok = false;
  assert.equal(await server.check(),false);
  state.ok = true;
  assert.equal(await server.check(),true);
  assert.equal(state.calls,4); // two loopback addresses on failure
});
test('paired devices bypass and invalidate the local check', async () => {
  const {state,server,window} = setup();
  await server.check();
  window.laptopLink = {on:true,models:async()=>({ok:false})};
  assert.equal(await server.check(),false);
  window.laptopLink.on = false;
  assert.equal(await server.check(),true);
  assert.equal(state.calls,2);
});
test('rapid follow-ups reuse local availability without extending its lifetime', async () => {
  const {state,server} = setup();
  for (let i = 0; i < 10000; i++) {
    state.now += 3000;
    if (i % 50 === 0) state.now += 60000;
    assert.equal(await server.check(), true);
  }
  assert.equal(state.calls, 2000);
});
