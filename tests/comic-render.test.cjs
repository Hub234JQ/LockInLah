const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../frontend/pages/anime',name+'.js'),'utf8');
const stories=read('stories');
const source=read('comics')+'\n'+stories.slice(stories.indexOf('async function storyComfyImage'),stories.indexOf('/* Drawing and the talking'));
const panel={who:['A'],picture:'Facing away in the rain',lines:[],caption:''};
const cast=[{name:'A',look:'red hair'}];
function setup(){
  const c={STORY_COMFY_URL:'http://127.0.0.1:8188',AbortController,AbortSignal,URLSearchParams,setInterval,clearInterval,setTimeout,crypto,LMS_OK:true,
    ls:{get:(k,v)=>v,set(){}},esc:s=>s,storyKey:()=>1,app:{querySelectorAll:()=>[]}};
  vm.runInNewContext(source+';this.queue=COMIC',c);
  return c;
}
test('render profile and completed job cleanup',async()=>{
 const c=setup();let workflow,cancelled=0;
 c.fetch=async(_,o)=>{workflow=JSON.parse(o.body).prompt;return {ok:true,json:()=>({prompt_id:'a'})}};
 c.storyComfyFetch=async()=>({json:()=>({a:{outputs:{7:{images:[{filename:'a.png',type:'output'}]}}}}),blob:()=>({size:1,type:'image/png'})});
 c.storyImageType=()=>true;c.storyFileImage=()=>true;c.storyComfyCancel=()=>cancelled++;
 for(const [kind,fast,width,steps] of [['wide',true,576,10],['square',true,512,10],['wide',false,960,20],['revi',true,768,24]]){
   const ctrl=new AbortController();
   await c.storyComfyImage('m','test',kind,ctrl.signal,1,{fast});
   ctrl.abort();assert.equal(cancelled,0);
   assert.equal(workflow[4].inputs.width,width);assert.equal(workflow[5].inputs.steps,steps);
 }
});
test('illustration framing and style constraints',()=>{
 const c=setup();
 assert.match(c.comicPageHTML([panel],cast,{id:'s'}),/Redraw/);
 assert.match(c.comicPrompt(panel,cast),/face close-up/);
 assert.doesNotMatch(c.comicPrompt(panel,cast),/facing away/i);
 assert.match(c.comicPrompt(panel,cast,{ink:true}),/screentone/);
 assert.throws(()=>c.comicPrompt({...panel,picture:'child'},cast,{adult:true}));
 assert.throws(()=>c.comicPrompt({...panel,picture:'photorealistic'},cast,{adult:true}));
});
test('pausing between panels preserves the current job and resumes once',async()=>{
 const c=setup(),done=[];
 Object.assign(c,{comicNote(){},comicPaint(){},storyComfyRoom(){},storyComfyDone(){},comicSmall:i=>i,
 storyArtRecord:async(k,v)=>done.push(v),storyComfyImage:async(m,p,k,signal,seed)=>{
  if(seed===1)c.comicHold(true);
  assert.equal(signal.aborted,false);return seed;
 }});
 c.queue.jobs=[1,2].map(seed=>({account:1,cast,scene:{id:'s',comic:[panel,panel]},i:seed-1,seed}));
 await c.comicRun();assert.deepEqual(done,[1]);
 c.comicHold(false);await c.comicRun();assert.deepEqual(done,[1,2]);
});
test('panel directions are scoped to the enabled editor and override automatic framing',()=>{
 const c=setup(),scene={id:'s'},duo=[...cast,{name:'B',look:'man with black hair'}];
 vm.runInNewContext("COMIC_EDIT='s'",c);
 assert.doesNotMatch(c.comicPageHTML([panel],cast,scene),/data-cm-f="direction"/);
 const selected={...panel,direction:'kiss'};
 assert.match(c.comicPageHTML([selected],duo,scene,true),/value="kiss" selected/);
 assert.match(c.comicPrompt(selected,duo,{adult:true}),/two faces in profile/);
 assert.throws(()=>c.comicPrompt(selected,cast,{adult:true}),/two adult characters/);
 assert.doesNotMatch(c.comicPrompt(selected,duo),/two faces in profile/);
 assert.equal(c.comicSceneDirection({...panel,picture:'a kiss'} )[0],'kiss');
 assert.equal(c.comicSceneDirection({...panel,picture:'no kiss'} )[0],'portrait');
 assert.equal(c.comicSceneDirection({...panel,direction:'invalid'})[0],'portrait');
 assert.throws(()=>c.comicPrompt(selected,[...cast,{name:'B',look:'teenager'}],{adult:true}));
});
