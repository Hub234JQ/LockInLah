const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');

const groups=[
  [/Study/,['what can you do','what can Revi do','what can you do for me','how can you help me','what are your capabilities']],
  [/timetable/i,['what can you do on this site','what can you do in LockInLah','what can you do on the website','what can I do here','what can you do in this app']],
  [/remote control/i,['what can you do on my system','can you control my computer','can you access my PC','can you run commands on my laptop','can you install apps on my device']],
  [/linked folder/i,['can you read my files','can you edit my files','can you access my folders','what files can you see','can you browse my hard drive']],
  [/screen/i,['can you see my screen','can you access my camera','can you use my microphone','can you see my desktop','can you hear me without permission']]
];
let round=0;
for(const [pattern,questions] of groups)for(const base of questions){
  for(const q of [base+'?',base.toUpperCase()+'!', 'Hey Revi, '+base+' please?', '  '+base.replaceAll(' ','  ')+' lah  ']){
    test('Capability '+ ++round+' '+q,async()=>{
      const window={},env={window,Intl,URL,Date};
      for(const f of ['ai-facts','revi-live'])runInNewContext(readFileSync(join(__dirname,'../frontend/js/'+f+'.js'),'utf8'),env);
      const result=await window.reviLive.find(q,[]);
      assert.match(result?.a||'',pattern);
      assert.equal(result.kind,'chat');
      assert.ok(result.next.length);
      for(const next of result.next)assert.ok(window.reviLive.self(next),next);
    });
  }
}
