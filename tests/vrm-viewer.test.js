import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source=readFileSync(new URL('../frontend/js/revi-vrm.js',import.meta.url),'utf8');
const ctx={Blob,TextDecoder};
runInNewContext(source.slice(source.indexOf('  function avatarPreview'),source.indexOf('  function extractVowels')),ctx);

function sample(legacy=false,offset=0){
  const extensions=legacy?{VRM:{meta:{texture:0}}}:{VRMC_vrm:{meta:{thumbnailImage:0}}};
  const json=Buffer.from(JSON.stringify({extensions,textures:[{source:0}],images:[{mimeType:'image/png',bufferView:0}],bufferViews:[{buffer:0,byteOffset:offset,byteLength:4}]}));
  const n=Math.ceil(json.length/4)*4;
  const buf=Buffer.alloc(n+32,32);
  [0x46546c67,2,buf.length,n,0x4e4f534a].forEach((v,i)=>buf.writeUInt32LE(v,i*4));
  json.copy(buf,20);
  buf.writeUInt32LE(4,n+20);
  buf.writeUInt32LE(0x004e4942,n+24);
  buf.write('test',n+28);
  return buf.buffer;
}

test('Local thumbnails work for both avatar formats and stay within the binary chunk',async()=>{
  for(const legacy of [true,false]){
    assert.equal(await ctx.avatarPreview(sample(legacy)).text(),'test');
    assert.equal(ctx.avatarPreview(sample(legacy,10)),null);
  }
  assert.throws(()=>ctx.avatarPreview(sample().slice(0,20)));
});

test('The viewer retries WebGL 2 on the same canvas without antialiasing',()=>{
  const calls=[],gl={isContextLost:()=>false};
  const canvas={getContext(type,opts){calls.push([type,opts.antialias]);return opts.antialias?null:gl}};
  assert.equal(ctx.makeContext(canvas),gl);
  assert.deepEqual(calls,[['webgl2',true],['webgl2',false]]);
  assert.equal(ctx.makeContext({getContext(){throw Error('disabled')}}),null);
});

test('WebGPU keeps shared avatar textures and hides shader-only outlines',()=>{
  const toon={isShaderMaterial:true,map:{},visible:true,opacity:0.8,transparent:true};
  const outline={...toon,isOutline:true};
  const plain={isMeshStandardMaterial:true};
  const mesh={isMesh:true,material:[toon,outline,plain]};
  const other={isMesh:true,material:toon};
  class MeshBasicMaterial {constructor(opts){Object.assign(this,opts)}}
  ctx.usePortableMaterials({traverse:fn=>[mesh,other].forEach(fn)},{MeshBasicMaterial});
  assert.ok(other.material instanceof MeshBasicMaterial);
  assert.equal(other.material,mesh.material[0]);
  assert.equal(other.material.map,toon.map);
  assert.equal(other.material.opacity,0.8);
  assert.equal(other.material.visible,true);
  assert.equal(mesh.material[1].visible,false);
  assert.equal(mesh.material[2],plain);
});

test('Waifu 2D portrait uses half-body standing layout (not circle crop) and keeps stage uncluttered',()=>{
  assert.match(source,/aria-label="2D Waifu portrait"[\s\S]*object-position:center bottom/);
  assert.doesNotMatch(source,/border-radius:50%/);
  assert.match(source,/async function cycleAvatar/);
  assert.match(source,/async function captureHalfBodyBlob/);
});

test('English streaming reader waits for full sentences instead of splitting mid-sentence on commas and batches queued sentences',async()=>{
  const noema=readFileSync(new URL('../frontend/js/noema.js',import.meta.url),'utf8');
  const spoken=[];
  let releaseFirst;
  const firstWait=new Promise(r=>{releaseFirst=r;});
  const ctx={S:{turn:1},speechEnabled:()=>true,canSpeak:()=>true,japanese:()=>false,
    usingVox:()=>false,setMode(){},speak:async(text)=>{
      spoken.push(text);
      if(spoken.length===1) await firstWait;
    }};
  runInNewContext(noema.slice(noema.indexOf('function reader('),noema.indexOf('function showAnswer(')),ctx);
  const readTurn=ctx.reader(1,false);
  // Mid-sentence comma over 20 chars must NOT split prematurely
  readTurn('Well, to solve this equation cleanly, you first',false);
  await Promise.resolve();
  assert.deepEqual(spoken,[]);
  // Complete first sentence starts speaking immediately
  readTurn('Well, to solve this equation cleanly, you first isolate x.',false);
  await Promise.resolve();
  assert.deepEqual(spoken,['Well, to solve this equation cleanly, you first isolate x.']);
  // Two more sentences arrive while first is speaking -> batched into one continuous speak() call
  readTurn('Well, to solve this equation cleanly, you first isolate x. Next, divide both sides. Finally, check your answer.',true);
  releaseFirst();
  await readTurn('Well, to solve this equation cleanly, you first isolate x. Next, divide both sides. Finally, check your answer.',true);
  assert.deepEqual(spoken,[
    'Well, to solve this equation cleanly, you first isolate x.',
    'Next, divide both sides. Finally, check your answer.'
  ]);
});

test('position changes blend, mirror across rigs and reset for reduced motion',()=>{
  const state={position:0,wave:1};
  const {setPosition,applyPosition}=runInNewContext(source.slice(source.indexOf('  const positions = ['),source.indexOf('  function bodyLife('))+';({setPosition,applyPosition})',{ST:state,performance:{now:()=>0}});
  const arm={rotation:{x:0,z:0}};
  const rig={getNormalizedBoneNode:name=>name==='rightUpperArm'?arm:null};
  setPosition('3');
  assert.equal(state.wave,0);
  applyPosition(rig,1,1/60,false);
  assert.ok(arm.rotation.z>0&&arm.rotation.z<.7);
  applyPosition(rig,-1,1/60,true);
  assert.equal(arm.rotation.z,-.7);
  setPosition(99);
  assert.equal(state.position,3);
  setPosition(0);
  applyPosition(rig,1,1/60,true);
  assert.equal(arm.rotation.z,-1.18);
});

test('pose picker tracks the active position and avatar links open externally',()=>{
  const panel=readFileSync(new URL('../frontend/js/noema.js',import.meta.url),'utf8');
  const ui={window:{reviVrm:{getPosition:()=>2}}};
  runInNewContext(panel.slice(panel.indexOf('  function vrmPositions('),panel.indexOf('  function vrmHTML(')),ui);
  const html=ui.vrmPositions();
  assert.equal(html.match(/type="radio"/g).length,4);
  assert.equal(html.match(/ checked/g).length,1);
  assert.match(html,/value="2" checked/);
  const directory=ui.vrmDirectory();
  const links=directory.match(/https:\/\/hub\.vroid\.com\/en\/characters\/\d+\/models\/\d+/g);
  assert.equal(new Set(links).size,6);
  assert.doesNotMatch(directory,/src=/);
});
