let EDQMSG='';
/* saving the open project loads the page again, so the "saved" words wait here */
const edReload=(which,msg)=>{try{sessionStorage.setItem('rq-ed-msg',which+msg)}catch(e){}location.reload()};
try{const m=sessionStorage.getItem('rq-ed-msg');if(m){sessionStorage.removeItem('rq-ed-msg');if(m[0]==='q')EDQMSG=m.slice(1);else EDMSG=m.slice(1)}}catch(e){}
const edIsOpen=id=>(PROJ?PROJ.id:'aml')===id;
/* Edit project: the name, and the quiz topics, save separately */
function edSave(){
  const nm=((document.getElementById('edname')||{}).value||'').trim();if(!nm){EDMSG='The project needs a name.';return projects()}
  const id=EDP;if(!renameProj(id,nm)){EDMSG='Could not save.';return projects()}
  if(edIsOpen(id))return edReload('n','Name saved ✓');
  EDMSG='Name saved ✓';projects();
}
function edSaveQuiz(){
  const id=EDP;
  if(id==='aml'){const t={};document.querySelectorAll('[data-tn]').forEach(i=>{const v=i.value.trim();if(v)t[i.dataset.tn]=v.slice(0,80)});ls.set(AMLTK,t)}
  else{const p=PROJS.find(x=>x.id===id);if(!p)return;document.querySelectorAll('[data-tn]').forEach(i=>{const l=p.labs.find(x=>x[0]===i.dataset.tn);const v=i.value.trim();if(l&&v)l[1]=v.slice(0,80)});if(!saveProjs()){EDQMSG='Browser storage is full.';return projects()}}
  if(edIsOpen(id))return edReload('q','Topics saved ✓');
  EDQMSG='Topics saved ✓';projects();
}
function edDelTopic(c){
  const p=PROJS.find(x=>x.id===EDP);if(!p)return;
  if(p.labs.length<=1){EDDEL=null;EDMSG='A project needs at least one topic. Delete the whole project instead.';return projects()}
  clearQuestionChats('amlq-p-'+p.id,[labThread(c),...p.qs.filter(q=>q.l===c).map(q=>q.id)]);
  p.labs=p.labs.filter(l=>l[0]!==c);p.qs=p.qs.filter(q=>q.l!==c);if(p.files)delete p.files[c];
  saveProjs();EDDEL=null;EDMSG='Topic deleted.';projects();
}
const edProj=id=>id==='aml'?{id:'aml',name:AML_NAME(),labs:AML_LABS,qs:AML_B.filter(q=>!q.g)}:PROJS.find(x=>x.id===id);
function amlCopy(){
    const p=cleanProj({format:PFMT,name:'AML Test 2 (my copy)',labs:AML_LABS,qs:AML_B.filter(q=>!q.g).map(q=>q.t==='s'?{l:q.l,t:'s',q:q.q,a:q.a,k:q.k,c:q.c}:{l:q.l,q:q.q,o:q.o,a:q.a,e:q.e,c:q.c}),files:{}});
    if(!p)return;PROJS.push(p);if(!saveProjs()){PROJS.pop();IMPMSG='Browser storage is full.';return projects()}
  IMPMSG='Made an editable copy: "'+p.name+'". Open it to use it.';EDP=p.id;EDDEL=null;EDMSG='';projects();window.scrollTo(0,0);
}
function editProj(id){
  EDP=id;EDDEL=null;EDMSG='';EDQMSG='';projects();window.scrollTo(0,0);
}
/* rename a project (the built-in one keeps its name in a small override) */
function renameProj(id,name){
  const nm=String(name||'').trim().slice(0,60);if(!nm)return false;
  if(id==='aml'){if(nm==='AML Test 2')ls.del(AMLNK);else ls.set(AMLNK,nm);return true}
  const p=PROJS.find(x=>x.id===id);if(!p)return false;if(p.name!==nm)ndKeepColor(id,p.name);p.name=nm;return saveProjs();
}
function openProj(id){
  if(id==='aml'&&!AMLON)ls.set(AMLK,true);
  ls.set(AKEY,id);location.reload();
}
function switchOverviewProject(id,destination=overviewPage){
  if(id!=='aml'&&!PROJS.some(p=>p.id===id))return;
  if(id===tkPid()&&!OV.allProjs&&destination===overviewPage)return;
  OV.allProjs=false;
  if(id!==tkPid()){
    if(id==='aml'&&!AMLON){AMLON=true;ls.set(AMLK,true)}
    ls.set(AKEY,id);
    cancelGeneration();
    loadProject(id);
    loadProjectQuiz();
    document.title=PROJ?PNAME+' · LockInLah':APP_TITLE;
    RVLIST=null;TRK='lab';TRK_RUN=null;STARTMSG='';GENMSG='';GENDEL=false;
    Object.assign(OV,{form:false,edit:null,imp:null,msg:'',prefillDate:''});
    OV.wkExp.clear();
    CHAT={id:null,m:[]};CHAT_VIEW='';chatOffset=null;
  }
  destination();
  fillAsk();
  if(destination===overviewPage){
    [...app.querySelectorAll('.ov-sw-bar [data-a=ov-switch]')].find(button=>button.dataset.v===id)?.focus({preventScroll:true});
  }
}
async function delProj(id){
  const i=PROJS.findIndex(p=>p.id===id);if(i<0)return;PROJS.splice(i,1);saveProjs();
  /* remember the delete so the saved copy in the cloud can't bring it back, and send it now */
  const dead=lsr(DEADKEY,[]);if(!dead.includes(id)){dead.push(id);rawSet(DEADKEY,JSON.stringify(dead.slice(-200)))}
  if(SY.user||CDB.on){SY.queue.add(PKEY);clearTimeout(SY.timer);try{await syncPush()}catch(e){}}
  clearQuestionChats('amlq-p-'+id);
  ['p','cfg','s','gen','undo','folder-imports'].forEach(k=>{try{localStorage.removeItem('amlq-p-'+id+':'+k)}catch(e){}});
  DELP=null;if(PROJ&&PROJ.id===id)openProj(AMLON?'aml':(PROJS[0]?.id||''));else projects();
}

let MODAL=null;
function closeModal(){if(MODAL){MODAL.close?.();MODAL.remove();MODAL=null}}
