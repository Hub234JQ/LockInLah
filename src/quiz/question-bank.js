let P,CFG,S,BY,quizSetId,separateQuiz=false,studyFiles;
let RV=null,RVLIST=null;
const usableGenerated=q=>q&&LN[q.l]&&(q.t==='s'?typeof q.a==='string'&&Array.isArray(q.k):Array.isArray(q.o)&&q.o.length===4);
function quizSets(key=KEY){
  const sets=ls.get(key+':quiz-sets',[]);
  return Array.isArray(sets)?sets.filter(set=>typeof set?.id==='string'&&typeof set.name==='string'&&(set.separate===true||Array.isArray(set.topics))):[];
}
const currentQuizSet=()=>quizSets().find(set=>set.id===quizSetId);
const quizSetKey=(key,id)=>key+':quiz-set:'+id;
const quizKey=()=>quizSetId?quizSetKey(KEY,quizSetId):KEY;
const bankKey=()=>separateQuiz?quizKey():KEY;
const projectQuizKeys=key=>[key,...quizSets(key).filter(set=>set.separate).map(set=>quizSetKey(key,set.id))];
const activeQuizKey=()=>'rq-active-quiz-set:'+KEY;
const mainQuizName=(key,aml)=>String(ls.get(key+':main-name','')||'').trim().slice(0,60)||(aml?'Test 2':'Main quiz');
const baseQuizName=()=>mainQuizName(KEY,!PROJ);
function quizMaterials(key){
  const data=ls.get(key+':bank',null);
  return {labs:Array.isArray(data?.labs)?data.labs:[],qs:Array.isArray(data?.qs)?data.qs:[],files:data?.files||{}};
}
const quizTopics=()=>{
  const set=currentQuizSet();
  return set&&!set.separate?LABS.filter(([code])=>set.topics.includes(code)):LABS;
};
function loadQuizSession(){
  const key=quizKey(),topics=quizTopics().map(([code])=>code),saved=ls.get(key+':cfg',null);
  CFG=saved&&Array.isArray(saved.labs)?saved:{labs:topics,pool:'all',type:'mix',n:quizSetId?'all':20};
  if(!quizSetId){
    CFG.labs=[...new Set([...CFG.labs,...topics.filter(code=>!CFG.known?.includes(code))])];
    if(saved&&!CFG.known&&CFG.labs.length>1)CFG.labs=[];
  }
  if(separateQuiz&&saved)CFG.labs=[...new Set([...CFG.labs,...topics.filter(code=>!CFG.known?.includes(code))])];
  CFG.known=topics;
  CFG.labs=CFG.labs.filter(code=>topics.includes(code));
  CFG.order||='in';
  const run=ls.get(key+':s',null);
  S=Array.isArray(run?.ids)&&run.ids.every(id=>BY[id]&&(!quizSetId||topics.includes(BY[id].l)))?run:null;
}
function loadQuizBank(){
  separateQuiz=currentQuizSet()?.separate===true;
  const bank=separateQuiz?quizMaterials(bankKey()):PROJ||{labs:EMPTY?[]:AML_LABS,qs:EMPTY?[]:AML_B,files:{}};
  LABS.splice(0,LABS.length,...bank.labs);
  LN=Object.fromEntries(LABS);
  studyFiles=bank.files||{};
  UNIT=PROJ||separateQuiz?'Topics':'Labs';
  P=ls.get(bankKey()+':p',{})||{};
  B.splice(0,B.length,...bank.qs,...ls.get(bankKey()+':gen',[]).filter(usableGenerated));
  BY=Object.fromEntries(B.map(q=>[q.id,q]));
  loadQuizSession();
}
function loadProjectQuiz(){
  const saved=ls.get(activeQuizKey(),'');
  quizSetId=quizSets().some(set=>set.id===saved)?saved:'';
  loadQuizBank();
}
loadProjectQuiz();
const app=document.getElementById('app');
const TAB_VIEW_KEY='rq-tab-view';
let tabView=null;
try{tabView=JSON.parse(sessionStorage.getItem(TAB_VIEW_KEY)||'null')}catch{}
let SAMPLE=null,ASKQ=null,CHAT_SCREEN={},CHAT_VIEW='',CHAT={id:null,m:[]},ASKING=false,GENNING=false,GENMSG='',GENDEL=false;
let NPSEL=[],NP_METHOD='',SETP='',EDP=null,EDDEL=null,EDMSG='',GMSG='',SETMSG='',MAN=null,NPFORM=false,VIEW='home',NPT=null,NPBUSY=false,NPMSG='',DELP=null;
