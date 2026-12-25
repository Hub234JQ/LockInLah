const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../frontend/pages/anime',name+'.js'),'utf8');
const stories=read('stories');
const source=read('comics')+'\n'+stories.slice(stories.indexOf('async function storyComfyImage'),stories.indexOf('/* Drawing and the talking'));
const panel={who:['A'],picture:'Facing away in the rain',lines:[],caption:''};
const cast=[{name:'A',look:'red hair'}];
function setup(){
  const c={STORY_COMFY_URL:'http://127.0.0.1:8188',AbortController,AbortSignal,URLSearchParams,setInterval,clearInterval,setTimeout,clearTimeout,crypto,LMS_OK:true,
    ls:{get:(k,v)=>v,set(){}},esc:s=>s,storyAllowed:()=>true,storyKey:()=>1,app:{querySelectorAll:()=>[]}};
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
 assert.match(c.comicPrompt(panel,cast),/waist-up portrait/);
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
test('automatic opening respects order and negation',()=>{
 const c=setup();
 assert.equal(c.comicOpening('They kiss then embrace')[0],'kiss');
 assert.equal(c.comicOpening('They hug and kiss')[0],'embrace');
 assert.equal(c.comicOpening('They meet, then kiss'),null);
 assert.equal(c.comicOpening('Do not kiss'),null);
 assert.equal(c.comicOpening('A quiet street'),null);
});
test('verified role required for restricted options and saved entries',()=>{
 const c=setup(),listeners={};
 Object.assign(c,{STORY:{},VIEW:'home',document:{querySelectorAll:()=>[]},
  SY:{user:{uid:'a'},db:{},fs:{doc:(_,name)=>name,onSnapshot:(name,opts,fn)=>{listeners[name]=fn;return ()=>{}}}},
  localStorage:{'amlq-story:a':1},lsr:(key,fallback)=>key==='amlq-story:a'?{id:'a',title:'test',adult:true,scenes:[{text:'',choices:[]}]}:fallback});
 vm.runInNewContext(stories.slice(stories.indexOf('const storyKey='),stories.indexOf('const STORY_AI=')),c);
 const check=on=>{
  assert.equal(c.storyAllowed(),on);
  assert.equal(c.comicOptions().includes('cm-adult'),on);
  assert.equal(c.storyLibrary().length,on?1:0);
  assert.doesNotMatch(c.comicOptions(),/cm-opening/);
 };
 const doc=(data,fromCache=false)=>({exists:()=>!!data,data:()=>data,metadata:{fromCache}});
 c.storyWatchAccess();check(false);
 listeners.admins(doc({catalogAccess:true},true));check(false);
 listeners.admins(doc({}));check(false);
 listeners.admins(doc({catalogAccess:true}));check(true);
 listeners.admins(doc({}));check(false);
 listeners.restrictedAnimeControl(doc({uid:'a'}));check(true);
 listeners.admins(doc(null));check(false);
 c.SY.user=null;check(false);
});
test('review separates the idea from prose and uses the edited opening',()=>{
 const c=setup(),idea='Two adults kiss',draft='The rain begins. They kiss. No one speaks.';
 assert.equal(c.comicDraftText(idea,draft),draft);
 assert.equal(c.comicDraftText(idea,idea+'.\n\n'+draft),draft);
 assert.equal(c.comicReviewOpening(draft).opening[0],'kiss');
 assert.equal(c.comicReviewOpening('They do not kiss.').opening,null);
 assert.equal(c.comicReviewOpening('They embrace.').opening[0],'embrace');
 assert.equal(c.comicReviewOpening('Rain falls.\n\nThey kiss.').opening,null);
 const scene=c.comicReviewOpening('A laptop glows. '+c.comicDirection('solo')[1]+'. She could not sleep.');
 assert.equal(scene.opening[0],'solo');
 assert.equal(scene.screen,true);
});
test('single participant direction uses controlled setting and respects access',()=>{
 const c=setup(),direction=c.comicDirection('solo');
 assert.equal(c.comicOpening(direction[1])[0],direction[0]);
 assert.equal(c.comicOpening("She doesn't "+direction[1]),null);
 const scene={...panel,direction:direction[0],picture:'monitor privateMarker'};
 const text=c.comicPrompt(scene,cast,{adult:true});
 assert.match(text,/monitor beside subject/);
 assert.ok(text.includes(direction[2]));
 assert.doesNotMatch(text,/privateMarker/);
 c.storyAllowed=()=>false;
 assert.throws(()=>c.comicPrompt(scene,cast,{adult:true}));
});
test('setting validation explains the conflict and clears after editing',()=>{
 const c=setup();
 assert.match(c.comicRestriction({idea:'A 27-year-old at school'}),/School settings/);
 assert.equal(c.comicRestriction({idea:'A 27-year-old at work'}),'');
 assert.equal(c.comicRestriction({idea:'A 27-year-old at home'}),'');
 assert.ok(c.comicRestricted({cast:['A 17-year-old']}));
});
test('confirmed opening can recover a missing subject only when unambiguous',()=>{
 const c=setup(),empty={...panel,who:[]},pair=[...cast,{name:'B',look:'dark hair'}];
 assert.equal(c.comicSoloSubject(empty,cast,'At work'),cast[0]);
 assert.equal(c.comicSoloSubject(empty,pair,'At work'),null);
 assert.equal(c.comicSoloSubject(empty,pair,'Named A'),cast[0]);
 assert.equal(c.comicSoloSubject(panel,pair,'Named B'),null);
 assert.equal(c.comicSoloSubject({...panel,who:['A','B']},pair,'Named A'),null);
 assert.match(c.comicPrompt({...panel,picture:'private office',direction:'solo'},cast,{adult:true}),/private office/);
});
