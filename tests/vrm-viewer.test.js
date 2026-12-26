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
