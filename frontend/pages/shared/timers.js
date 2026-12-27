/* Timers that run only while something needs them, so an idle page does not wake the phone many times a second.
   tickWhile(fn, ms, need, off): runs fn every ms while need() is true and the tab is visible; off() runs when it stops.
   tickCheck() looks again; it also runs after every click, key, page change and when the tab is shown again. */
function tickWhile(fn,ms,need,off){const t={fn,ms,need,off,id:0};(tickWhile.all||(tickWhile.all=[])).push(t);tickCheck();return t}
function tickCheck(){
  for(const t of tickWhile.all||[]){
    let on=false;try{on=!document.hidden&&!!t.need()}catch{}
    if(on&&!t.id)t.id=setInterval(()=>{let go=false;try{go=!document.hidden&&!!t.need()}catch{}if(!go){clearInterval(t.id);t.id=0;try{t.off?.()}catch{}return}t.fn()},t.ms);
    else if(!on&&t.id){clearInterval(t.id);t.id=0;try{t.off?.()}catch{}}
  }
}
document.addEventListener('visibilitychange',tickCheck);
for(const k of['click','keydown','pointerup'])document.addEventListener(k,()=>setTimeout(tickCheck,0),true);
