/* ---------- 📋 Tracker: a project diary (steps by week) + to-do list. Signed-in accounts only.
   Data: one synced key amlq-tracker = {v,owner,cur,people:[{id,name,role,steps:[{id,title,date,why,did[],result,task,status}],todo:[{id,section,text,note,done}],todo0}]}.
   Import reads a Markdown chat export in the browser (tkParse); nothing is sent anywhere. All text is shown with esc(). ---------- */
const TK_KEY='amlq-tracker';
let PENDING_TRACKER=false;try{PENDING_TRACKER=location.hash==='#tracker'}catch(e){}
/* must-know steps: the ones to explain in a review. A step's own .key (set with its star) wins; otherwise it is guessed from the title */
const TK_KEYRX=/contract|pipeline|data card|\bdag|ingest|quarantine|reprocess|\btests?\b|risk|front.?end|\blive\b|\beda\b|approval|model|feature|schema|\bapi\b|offer/i;
const tkIsKey=s=>s.key!==undefined?!!s.key:TK_KEYRX.test(s.title||'');
const TK={keyOnly:ls.get('amlq-tk-keyonly',false),tab:'done',open:new Set(),imp:false,draft:null,pasted:'',fname:'',impMsg:'',resetArm:false,delArm:false,form:null,msg:'',replies:{},aiBusy:false,sugg:null,files:[],useAI:false,importRead:null,busyMsg:'',list:false,listDel:'',target:'',who:'',mapView:'list',mapFold:false,mapQ:'',ownBusy:false,ownMsg:'',ownTried:new Set(),mapDir:'',mapZoom:+ls.get('amlq-tk-mapzoom',1)||1,mapSel:'',mapStep:'',mapPath:'',mapOnly:'',repo:''};
/* who may use the Tracker: a signed-in Google account (not a live-game guest), or the claude.ai account in the artifact copy */
function trackerUser(){
  try{if(GUEST)return null}catch(e){}
  try{if(SY.user&&!SY.user.isAnonymous)return SY.user.uid}catch(e){}
  try{if(CDB.on)return 'claude.ai'}catch(e){}
  return null;
}
const tkId=()=>Math.random().toString(36).slice(2,10);
const tkCut=(s,n)=>{s=String(s??'').trim();return s.length>n?s.slice(0,n-1)+'…':s};
const tkArr=a=>Array.isArray(a)?a:[];
function tkLoad(){
  const u=trackerUser(),d=ls.get(TK_KEY,null);
  if(!d||typeof d!=='object'||!Array.isArray(d.people)||(d.owner&&d.owner!==u))return {v:1,owner:u,cur:'',people:[]};
  d.people=d.people.filter(p=>p&&typeof p==='object').map(p=>({...p,id:String(p.id||tkId()),name:String(p.name||'Tracker'),role:String(p.role||''),
    steps:tkArr(p.steps).filter(s=>s&&typeof s==='object').map(s=>({...s,did:tkArr(s.did).map(String)})),todo:tkArr(p.todo).filter(t=>t&&typeof t==='object'),todo0:tkArr(p.todo0)}));
  return d;
}
function tkSave(d,touch=d.cur){
  const t=touch&&d.people.find(x=>x.id===touch);if(t)t.updated=Date.now();
  d.owner=trackerUser();const j=JSON.stringify(d);
  if(j.length>800000){TK.msg='Too big to save (over 800 KB). Delete a tracker or some steps first.';return false}
  localStorage.setItem(TK_KEY,j);tkShareSoon(d,touch);return true;
}
/* each project has its own Study and its own trackers: a tracker keeps the id of its project in .proj.
   Trackers with no project (or whose project was deleted) are "not in a project" and can be moved into the open one. */
const tkPid=()=>{try{return PROJ?PROJ.id:AMLON?'aml':''}catch(e){return ''}};
const tkPname=id=>{try{return id==='aml'?(AMLON?AML_NAME():''):PROJS.find(x=>x.id===id)?.name||''}catch(e){return ''}};
const tkLoose=d=>d.people.filter(p=>!p.proj||!tkPname(p.proj));
const tkMine=d=>tkPid()?d.people.filter(p=>p.proj===tkPid()):tkLoose(d);
const tkCur=d=>{const m=tkMine(d);return m.find(p=>p.id===d.cur)||m[0]||null};
/* a main tracker can hold people's trackers under it: a person's tracker keeps .parent = the main tracker's id (same project) */
const tkIsTop=(d,x)=>!x.parent||!d.people.some(y=>y.id===x.parent&&y.id!==x.id&&y.proj===x.proj&&!y.parent);
const tkTopOf=(d,p)=>p&&!tkIsTop(d,p)?d.people.find(y=>y.id===p.parent):p;
const tkKids=(d,top)=>top?d.people.filter(x=>x.id!==top.id&&x.parent===top.id&&x.proj===top.proj):[];
/* "ShopSphere – Jun Qi" → "Jun Qi" */
const tkShort=n=>{n=String(n||'');const i=n.lastIndexOf(' – ');return i>0?n.slice(i+3):n};
/* the main tracker new trackers go under: the one named after the project, else the one that already has people */
const tkMainOf=d=>{const tops=tkMine(d).filter(x=>tkIsTop(d,x)),pn=tkPname(tkPid()).toLowerCase();return tops.find(x=>pn&&x.name.toLowerCase()===pn)||tops.find(x=>tkKids(d,x).length)||null};
/* tops first, each followed by its people */
const tkOrdered=d=>tkMine(d).filter(x=>tkIsTop(d,x)).flatMap(t=>[t,...tkKids(d,t)]);
const tkDay=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3]):NaN};
const tkFmt=(s,o={weekday:'short',day:'numeric',month:'short',year:'numeric'})=>{const t=tkDay(s);return isNaN(t)?'':new Intl.DateTimeFormat('en-GB',{...o,timeZone:'UTC'}).format(t)};
/* group steps into Week 1, Week 2… counted from the Monday of the first dated step; undated steps go last */
function tkWeeks(steps){
  const dated=steps.filter(s=>!isNaN(tkDay(s.date))).sort((a,b)=>tkDay(a.date)-tkDay(b.date)),undated=steps.filter(s=>isNaN(tkDay(s.date))),groups=[];
  if(dated.length){
    const first=tkDay(dated[0].date),mon=first-((new Date(first).getUTCDay()+6)%7)*864e5,DAY={day:'numeric',month:'short'};
    for(const s of dated){
      const w=Math.floor((tkDay(s.date)-mon)/(7*864e5))+1;let g=groups[groups.length-1];
      if(!g||g.w!==w){const a=mon+(w-1)*7*864e5,iso=t=>new Date(t).toISOString().slice(0,10);g={w,label:'Week '+w,range:tkFmt(iso(a),DAY)+' – '+tkFmt(iso(a+6*864e5),DAY),items:[]};groups.push(g)}
      g.items.push(s);
    }
  }
  if(undated.length)groups.push({w:0,label:'No date',range:'',items:undated});
  return groups;
}

