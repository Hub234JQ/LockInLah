const {test}=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require.resolve('../frontend/pages/ai/laptop-ai.js'),'utf8');
const stream=require('node:vm').runInNewContext(src.slice(src.indexOf('async function lmsStream('),src.indexOf('/* load the model before'))+';lmsStream',{TextDecoder});
const event=content=>'data: '+JSON.stringify({choices:[{delta:{content}}]})+'\r\n\r\n';
async function replay(chunks){
  let reads=0;
  const shown=[];
  const reader={read:async()=>({value:chunks[reads++],done:reads>chunks.length}),cancel:async()=>{}};
  const result=await stream({body:{getReader:()=>reader}},r=>shown.push([reads,r.text]));
  return {reads,shown,result};
}
test('10000 streamed replies deliver the first batch immediately and finish on DONE',async()=>{
  let updates=0,reads=0;
  for(let i=0;i<10000;i++){
    const words=Array.from({length:32},(_,k)=>' word'+(i+k));
    const n=[1,2,4,8,16][i%5],chunks=[];
    for(let j=0;j<32;j+=n)chunks.push(Buffer.from(words.slice(j,j+n).map(event).join('')));
    chunks.push(Buffer.from('data: [DONE]\n\n'));
    const r=await replay(chunks);
    assert.equal(r.shown[0][0],1);
    assert.equal(r.shown.at(-1)[1],words.join('').trim());
    assert.equal(r.result.choices[0].message.content,words.join(''));
    updates+=r.shown.length;reads+=r.reads;
  }
  assert.deepEqual({updates,reads},{updates:124000,reads:134000});
});
test('split Unicode, reasoning, finish reasons and an open connection',async()=>{
  const bytes=Buffer.from(event('<think>hidden')+event('</think>你好 🌱')+'data: {"choices":[{"finish_reason":"stop"}]}\ndata: [DONE]\n\n');
  const i=bytes.indexOf('🌱')+1;
  const r=await replay([bytes.subarray(0,i),bytes.subarray(i),Buffer.from(event('late'))]);
  assert.deepEqual(r.shown,[[2,'你好 🌱']]);
  assert.equal(r.result.choices[0].finish_reason,'stop');
  assert.equal(r.reads,2);
});
test('preserves errors and streams ending without a newline',async()=>{
  assert.equal((await replay([Buffer.from('data: {"error":"offline"}')])).result.error,'offline');
  assert.equal((await replay([Buffer.from(event('OK').trim())])).shown[0][1],'OK');
});
test('fragmented tags stay hidden and ordinary angle brackets survive',async()=>{
  const parts=['Hello','<Th','InK>','hidden','</thi','nk>',' there','<think>more</think>',' 2 < 3',' <'];
  const r=await replay(parts.map(p=>Buffer.from(event(p))));
  assert.deepEqual(r.shown.map(x=>x[1]),['Hello','Hello there','Hello there 2 < 3','Hello there 2 < 3 <']);
  assert.equal(r.result.choices[0].message.content,parts.join(''));
});
