import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read = name => readFileSync(new URL('../frontend/'+name, import.meta.url),'utf8');
const window={};
runInNewContext(read('js/revi-art.js'),{window});
test('generation is distinct from search, information and video requests',()=>{
  const {request}=window.reviArt;
  assert.equal(request('Can you generate an image of a lighthouse?'),'a lighthouse');
  assert.equal(request('Draw a blue boat'),'a blue boat');
  assert.equal(request('Create an image'),'');
  for(const q of ['Show me a picture of Tokyo','How do I draw a tree?','Make a video','Make me a study plan']) assert.equal(request(q),null);
});
test('local workflow uses the selected checkpoint and reports a failed job',async()=>{
  const code=read('pages/anime/stories.js');
  const calls=[];
  const generate=runInNewContext(code.slice(code.indexOf('const STORY_COMFY_URL'),code.indexOf('async function storyFileImage'))+';storyComfyImage',{
    ON_LOCALHOST:false,AbortSignal,crypto,fetch:async(url,opts)=>{
      calls.push([url,opts]);
      return {ok:true,json:async()=>calls.length===1?{prompt_id:'abc'}:{abc:{status:{status_str:'error'}}}};
    }
  });
  await assert.rejects(generate('sample.safetensors','test','revi'),/could not finish/);
  assert.equal(calls[0][0],'http://127.0.0.1:8188/prompt');
  const {prompt}=JSON.parse(calls[0][1].body);
  assert.equal(prompt[1].inputs.ckpt_name,'sample.safetensors');
  assert.equal(prompt[2].inputs.text,'test');
  assert.equal(prompt[4].inputs.width,768);
  assert.equal(calls[1][0],'http://127.0.0.1:8188/history/abc');
});
test('illustration requests accept style before the noun',()=>{
  assert.equal(window.reviArt.request('Make an adult manga illustration of a pilot'),'adult manga illustration of a pilot');
  assert.equal(window.reviArt.request('Find adult videos'),null);
});

test('common idioms do not trigger image generation',()=>{
  for(const text of ['draw up a contract','draw out a discussion','draw back the curtain','sketch out a plan','paint over a stain','paint a rosy picture of sales']){
    assert.equal(window.reviArt.request(text),null,text);
  }
});
