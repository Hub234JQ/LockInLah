/* Some pages load their code only the first time they are used, so the phone starts faster.
   frontend/lazy.txt lists them. node tools/site.mjs sync moves their functions to frontend/parts/<part>.js and writes
   a stand-in for each one other code calls (frontend/parts/doors.js, right below this file).
   A part runs inside this page's own block with eval, so it sees every name here, as if it had never moved.
   Calling a stand-in before its part is here fetches the part at once (a short wait). To avoid that wait, every part is
   fetched quietly a few seconds after the page is ready, and kept by the offline cache (sw.js). */
const LIL_PARTS=new Map(),lilPartWhy=new Map(),lilPartDone=new Map(),lilPartText=new Map(),lilPartGet=new Map(),lilPartBusy=new Set();
/* direct eval: the part's code sees this block's names. Its last line is ({name,…}), the functions the stand-ins call. */
function lilPartRun(){return eval(arguments[0])}
/* a part from a newer version of the site (it changed while this page was open) would not fit this page: reload instead */
const lilPartFits=(name,text)=>text.trimEnd().endsWith('/*v='+(LIL_PARTS.get(name)||'').split('?v=')[1]+'*/');
function lilPartStart(name,text){
  if(lilPartDone.has(name))return lilPartDone.get(name);
  if(!lilPartFits(name,text)){setTimeout(()=>location.reload(),300);throw Error('LockInLah was just updated. Reloading…')}
  if(lilPartBusy.has(name))throw Error('Part '+name+' asked for itself while it was starting');
  lilPartBusy.add(name);
  try{const out=lilPartRun(text);lilPartDone.set(name,out);lilPartText.delete(name);return out}
  finally{lilPartBusy.delete(name)}
}
/* a stand-in was called: the part must be here now */
function lilPartNeed(name){
  if(lilPartDone.has(name))return lilPartDone.get(name);
  lilPartWhy.set(name,String(new Error().stack).split('\n').slice(2,5).map(l=>l.trim().replace(/\(.*/,'')).join(' < ')); // which stand-in asked, for lilParts()
  let text=lilPartText.get(name);
  if(text==null){
    const url=LIL_PARTS.get(name),r=new XMLHttpRequest();
    if(!url)throw Error('No part called '+name);
    r.open('GET',url,false);r.send();
    if(r.status!==200||!r.responseText)throw Error('Could not load the '+name+' page. Check your internet, then try again.');
    text=r.responseText;
  }
  return lilPartStart(name,text);
}
/* fetch a part's text without running it */
function lilPartFetch(name){
  if(lilPartDone.has(name)||lilPartText.has(name))return Promise.resolve();
  if(!lilPartGet.has(name)){
    const url=LIL_PARTS.get(name);
    lilPartGet.set(name,(url?fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.text()}):Promise.reject(Error('No part called '+name)))
      .then(t=>{if(!lilPartDone.has(name)&&lilPartFits(name,t))lilPartText.set(name,t)})
      .catch(e=>{lilPartGet.delete(name);throw e}));
  }
  return lilPartGet.get(name);
}
/* load a part without blocking: await lilPartLoad('watch') before calling into it */
const lilPartLoad=name=>lilPartFetch(name).then(()=>lilPartNeed(name));
/* fetch every part's text once the page has settled, one at a time, so later pages open with no wait */
function lilPartWarm(){
  if(navigator.connection?.saveData)return;
  [...LIL_PARTS.keys()].reduce((p,n)=>p.then(()=>lilPartFetch(n).catch(()=>{})),Promise.resolve());
}
if(document.readyState==='complete')setTimeout(lilPartWarm,4000);else addEventListener('load',()=>setTimeout(lilPartWarm,4000),{once:true});
window.lilParts=()=>[...LIL_PARTS.keys()].map(n=>({part:n,state:lilPartDone.has(n)?'running':lilPartText.has(n)?'fetched':'not yet',asked:lilPartWhy.get(n)||''}));
