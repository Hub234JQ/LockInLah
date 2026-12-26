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
