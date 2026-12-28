// node tools/revi-1000.mjs [report.json]. No network or user data.
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const window={},env={window,Intl,Date};
for(const name of ['ai-facts','revi-live'])runInNewContext(readFileSync(new URL('../frontend/js/'+name+'.js',import.meta.url),'utf8'),env);
const api=window.reviLive, results=[];
function check(group,q,expected,fn,history=[]){
  const start=performance.now();
  let actual;
  try{actual=fn(q,history)??null}catch(e){actual='Error '+e.message}
  results.push({group,q,history,expected,actual,ok:actual===expected,ms:performance.now()-start});
}
const files={Word:'docx',CSV:'csv',Excel:'xlsx',PDF:'pdf',PowerPoint:'pptx',Python:'py',JavaScript:'js',HTML:'html',JSON:'json',text:'txt'};
const prior=content=>[{role:'assistant',content}];
const chat=(q,a)=>[{role:'user',content:q},...prior(a)];
const doc=(q,h)=>api.markdownRequest(q,h);
const type=(q,h)=>doc(q,h)?.ext;
const title=(q,h)=>type(q,h)==='pptx'?doc(q,h).text.split('\n')[0]:null;
const prefixes=['','Please ','Revi, ','Can you ','Could you ','pls ','Hey Revi, ','Would you ','Help me ','Hi Revi, '];
const sum=q=>window.aiFacts.sum(q)?.split('\n')[0].replace(/,/g,'').match(/-?\d+(?:\.\d+)?(?=\.?$)/)?.[0];
for(let i=0;i<100;i++){
  const n=i%10,k=Math.floor(i/10),p=prefixes[k];
  const name=['Animal Lover','Ocean Life','Clean Water','Urban Gardens','Study Skills','Solar Power','Robotics','Earth Day','Team Planning','Wild Birds'][n];
  const lead=['create a slide for me. title ','make a PowerPoint called ','generate a pptx titled ','prepare one slide named ','create a presentation with the title ','make a slide. title:','build a slide deck titled ','give me a slide with title ','create a pptx slide titled ','make me a presentation called '][k];
  check('Titled slides',lead+name,'# '+name,title);
  const request='create a slide titled '+name;
  const history=chat(request,'Preview ready.');
  check('Corrections',['no actual pptx','give me download option','download it','send me the download link','where is the download button','I meant a real PPTX file','wrong, i mean the '+name+' generate me a pptx slide and download it','can I download it?','let me download it','I need the actual PowerPoint'][k],'# '+name,title,history);
  const [fmt,ext]=Object.entries(files)[n];
  const payload='Entry '+(i+1);
  check('Exports',p+'create a '+fmt+' file for me to download',ext,type,prior(payload));
  check('Reopen file',['download it','give me download option','where is the download link?','show me the download button','let me download it','send me the file','download again','give me the actual file','where is my file?','can I download it?'][k],ext+':'+payload,(q,h)=>{const d=doc(q,h);return d&&d.ext+':'+d.text},[...prior(payload),...chat(p+'save this as '+fmt,'Preview ready.')]);
  check('No unintended exports',p+['explain how to create a ','do not export a ','compare PDF with ','tell me about ','describe a ','explain the difference between Word and ','show me a tutorial for ','avoid sending a ','help me understand ','explain why I need a '][k]+fmt+' file',null,type,history);
  const [command,mode]=[['run regression','regression'],['do linear regression','regression'],['open classification','classification'],['predict','prediction'],['run a prediction','prediction'],['open the regression tool','regression'],['classify','classification'],['run classification analysis','classification'],['show me prediction','prediction'],['open the classification panel','classification']][n];
  check('Analysis requests',p+command,mode,q=>api.analysisRequest(q)?.analysis);
  const [question,marker]=[['what can you do','Study'],['what can you do on this site','timetable'],['can you read my files','linked folder'],['can you see my screen','screen'],['can you access my pc','remote control'],['can you access my camera','permission'],['can you use my microphone','permission'],['can you edit my files','permission'],['what are your capabilities','Study'],['can you install apps on my laptop','remote control']][n];
  const style=['','hey Revi, ','please ','revi, ','hi revi, ','yo revi, ','pls ','Revi, please ','Hey Revi, pls ','Hi Revi, please '][k];
  check('Permissions and help',style+question+'?',true,q=>api.self(q)?.a.includes(marker));
  const a=i+11,b=i%7+2;
  check('Arithmetic',[`${a} minus ${b}`,`${a} multiplied by ${b}`,`${a} plus ${b} times 2`,`calculate ${a}-${b}`,`(${a} + ${b}) * 3`][i%5],String([a-b,a*b,a+2*b,a-b,(a+b)*3][i%5]),sum);
  const rows=[1,2,3,4].map(x=>[x,x*b+a].join(',')).join('\n');
  check('Regression',rows+' target 5',String(5*b+a),()=>api.analyse('regression',rows,'5').match(/Predicted y\*\* — (\d+)/)?.[1]);
  const labels=[a+',Low',a+1+',Low',a+2+',High',a+3+',High'].join('\n');
  const x=a+[0,1.5,3][i%3];
  check('Classification',labels+' target '+x,['Low','Undecided (tie)','High'][i%3],()=>api.analyse('classification',labels,x).split(' — ')[1].split('\n')[0]);
}
assert.equal(new Set(results.map(r=>JSON.stringify([r.q,r.history]))).size,1000);
for(const g of new Set(results.map(r=>r.group)))console.log(g,results.filter(r=>r.group===g&&r.ok).length);
const times=results.map(r=>r.ms).sort((a,b)=>a-b);
const summary={total:results.length,passed:results.filter(r=>r.ok).length,p95ms:times[949]};
console.log(summary);
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({summary,results},null,2));
if(summary.passed!==1000)process.exitCode=1;
