import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const src=readFileSync(new URL('../frontend/js/revi-vox.js',import.meta.url),'utf8');
function engine(fetch){
  const window={};
  runInNewContext(src,{window,fetch});
  return window.reviVox;
}
test('local speech lists talk voices including ID zero and ignores song voices',async()=>{
  const vox=engine(async(url,o)=>{
    assert.equal(url,'http://127.0.0.1:50021/speakers');
    assert.equal(o.credentials,'omit');
    assert.equal(o.redirect,'error');
    return Response.json([{name:'A',styles:[{name:'Soft',id:0,type:'talk'},{name:'New',id:2,type:'streaming_talk'},{name:'Sing',id:4,type:'sing'}]}]);
  });
  const list=await vox.speakers();
  assert.equal(list.length,2);
  assert.ok(list.some(v=>v.id===0));
  assert.equal(list[0].localService,true);
});
test('local speech passes speed and pitch to the selected speaker only',async()=>{
  const urls=[];
  const vox=engine(async(url,o)=>{
    urls.push(new URL(url));
    assert.equal(o.method,'POST');
    assert.equal(o.cache,'no-store');
    if(urls.length===1)return Response.json({accent_phrases:[]});
    const query=JSON.parse(o.body);
    assert.equal(query.speedScale,.9);
    assert.ok(query.pitchScale<0);
    return new Response(new Uint8Array(80),{headers:{'Content-Type':'audio/wav'}});
  });
  const wav=await vox.render('はい。',7,.9,.95);
  assert.equal(wav.size,80);
  assert.equal(urls[0].searchParams.get('text'),'はい。');
  assert.deepEqual(urls.map(u=>u.pathname),['/audio_query','/synthesis']);
  assert.ok(urls.every(u=>u.origin==='http://127.0.0.1:50021'&&u.searchParams.get('speaker')==='7'));
});
test('disconnected local speech fails without redirecting to a different engine',async()=>{
  let count=0;
  const vox=engine(async()=>{count++;return new Response('',{status:503})});
  await assert.rejects(vox.render('こんにちは',0,1,1),/503/);
  await assert.rejects(vox.render('こんにちは',-1,1,1),/speaker/);
  assert.equal(count,1);
});
test('speaker list sorts by English name, prefers normal and reads older saved choices',async()=>{
  const vox=engine(async()=>Response.json([
    {name:'ずんだもん',styles:[{name:'ノーマル',id:3}]},
    {name:'九州そら',styles:[{name:'あまあま',id:15},{name:'ノーマル',id:16},{name:'ささやき',id:19}]}
  ]));
  const list=await vox.speakers();
  assert.deepEqual(Array.from(list,v=>v.speaker+' '+v.expression),['Kyushu Sora Normal','Kyushu Sora Sweet','Kyushu Sora Whisper','Zundamon Normal']);
  assert.equal(vox.describe({name:'九州そら · あまあま',id:15}).expression,'Sweet');
});
test('diagnostic identifies the local engine and rejects unexpected versions',async()=>{
  const vox=engine(async(url,options)=>{
    assert.equal(url,'http://127.0.0.1:50021/version');
    assert.equal(options.cache,'no-store');
    assert.equal(options.credentials,'omit');
    return Response.json('0.26.2');
  });
  assert.equal(await vox.version(),'0.26.2');
  await assert.rejects(engine(async()=>Response.json('unknown')).version(),/Unexpected/);
});
test('diagnostic separates speech query, synthesis and playback errors',async()=>{
  for(const step of ['Speech query','Speech synthesis']){
    const vox=engine(async url=>step==='Speech synthesis' && url.includes('audio_query')?
      Response.json({}):new Response('',{status:503}));
    await assert.rejects(vox.render('test',0,1,1),e=>e.stage===step&&vox.failure(e).includes(step+' failed (HTTP 503)'));
    assert.match(vox.failure(Error()),/Audio playback/);
  }
});

function playback() {
  const window={}, requests=[], clips=[];
  class Audio {
    async play(){ clips.push(this); this.onplaying(); }
    pause(){ this.paused=true; }
    removeAttribute(){}
  }
  async function fetch(url){
    const path=new URL(url).pathname;
    requests.push(path);
    if(path==='/version') return Response.json('0.26.2');
    if(path==='/audio_query') return Response.json({});
    return new Response(new Uint8Array(80),{headers:{'Content-Type':'audio/wav'}});
  }
  runInNewContext(src,{window,fetch,Audio,URL,AbortSignal,AbortController});
  const controller=new AbortController();
  const play=(parts,test=false,rate=1)=>window.reviVox.playParts(parts,{id:15},rate,1,controller.signal,()=>{},test);
  return {play,controller,clips,requests,vox:window.reviVox};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('prepares two clips ahead and cancels the queue on stop',async()=>{
  const {play,controller,clips,requests}=playback();
  const done=play(['one','two','three','four']);
  await tick();
  assert.equal(requests.filter(x=>x==='/synthesis').length,3);
  assert.equal(clips.length,1);
  controller.abort();
  await assert.rejects(done,{name:'AbortError'});
  assert.equal(clips[0].paused,true);
  assert.equal(clips.length,1);
});
test('only an unchanged preview reuses audio and still checks the engine',async()=>{
  const {play,clips,requests}=playback();
  for(const [preview,rate] of [[true,1],[true,1],[true,1.2],[false,1.2],[false,1.2]]){
    const done=play(['sample'],preview,rate);
    await tick();
    clips.at(-1).onended();
    await done;
  }
  assert.equal(requests.filter(x=>x==='/synthesis').length,4);
  assert.equal(requests.filter(x=>x==='/version').length,1);
});
test('returning greeting joins warmup, then reuses only matching fixed phrases',async()=>{
  const {play,clips,requests,vox}=playback();
  vox.warmGreeting({id:15},1,1,true);
  for(const rate of [1,1,1.15]){
    const done=play(['おかえりなさい。'],false,rate);
    await tick();
    clips.at(-1).onended();
    await done;
  }
  assert.equal(requests.filter(x=>x==='/synthesis').length,2);
});
test('optional English voices load on demand and play without the Japanese engine',async()=>{
  const window={},workers=[];
  class Worker {
    constructor(){workers.push(this)}
    postMessage({id,voice}){this.voice=voice;this.onmessage({data:{id,wav:new Blob([new Uint8Array(80)])}})}
    terminate(){this.stopped=true}
  }
  class Audio {
    async play(){this.onplaying();this.onended()}
    pause(){}
    removeAttribute(){}
  }
  runInNewContext(src,{window,Worker,Audio,URL,AbortSignal,AbortController});
  const {englishVoices,playParts,closeEnglish}=window.reviVox;
  assert.equal(new Set(englishVoices.map(v=>v.id)).size,28);
  assert.equal(workers.length,0);
  const heard=[];
  await playParts(['Hello.','Good morning.'],englishVoices.find(v=>v.name==='Emma'),1,1,new AbortController().signal,t=>heard.push(t));
  assert.equal(workers[0].voice,'bf_emma');
  assert.deepEqual(heard,['Hello.','Good morning.']);
  closeEnglish();
  assert.equal(workers[0].stopped,true);
});

test('a sentence that keeps failing is skipped and the rest still plays',async()=>{
  const window={},clips=[],heard=[];let n=0;
  class Audio { async play(){ clips.push(this); this.onplaying(); this.onended(); } pause(){} removeAttribute(){} }
  async function fetch(url){
    const u=new URL(url);
    if(u.pathname==='/audio_query'){ if(u.searchParams.get('text')==='bad') return new Response('',{status:500}); return Response.json({}); }
    return new Response(new Uint8Array(80),{headers:{'Content-Type':'audio/wav'}});
  }
  runInNewContext(src,{window,fetch,Audio,URL,AbortSignal,AbortController});
  await window.reviVox.playParts(['one','bad','three'],{id:15},1,1,new AbortController().signal,t=>heard.push(t));
  assert.deepEqual(heard,['one','bad','three']);
  assert.equal(clips.length,2);
});
