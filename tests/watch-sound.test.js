import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../frontend/pages/watch/playback.js',import.meta.url),'utf8');
const player=source.slice(source.indexOf('function awEnableSound'),source.indexOf('function awRenderEpisodePlayer'));
function setup(){
  const state={smartWatch:true,node:{defaultMuted:true,muted:true,volume:0,play:async()=>{}}};
  const start=runInNewContext(player+';awTryEpisodePlay',{awEpisodePlayer:state,clearTimeout});
  return {state,start:()=>start(state)};
}
test('new library playback requests sound once and respects subsequent mutes',()=>{
  const {state,start}=setup();
  start();
  assert.equal(state.node.defaultMuted,false);
  assert.equal(state.node.muted,false);
  assert.equal(state.node.volume,1);
  state.node.muted=true;
  start();
  assert.equal(state.node.muted,true);
});
test('volume and a mute chosen during loading are preserved',()=>{
  const {state,start}=setup();
  state.node.volume=0.35;
  start();
  assert.equal(state.node.volume,0.35);
  const second=setup();
  second.state.soundAdjusted=true;
  second.start();
  assert.equal(second.state.node.muted,true);
});
test('blocked audible playback prompts for a user gesture',async()=>{
  const {state,start}=setup();
  let prompted=false;
  state.paintSoundPrompt=()=>{prompted=true};
  state.node.play=async()=>{throw new DOMException('Play blocked','NotAllowedError')};
  start();
  await Promise.resolve();
  assert.equal(state.audioBlocked,true);
  assert.equal(prompted,true);
});
