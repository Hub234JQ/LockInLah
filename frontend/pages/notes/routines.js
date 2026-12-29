/* Routines: things Revi does by itself at a set time, like a morning brief or "every Sunday list my tests for the week".
   They run in this browser while LockInLah is open, or the next time it is opened that day. The list syncs with your account (amlq-routines);
   what ran and the answers stay on this device. Email is read by LM Studio on this laptop only, and only while Gmail is connected (an hour at a time). */
const RT_KEY='amlq-routines',RT_LAST='rq-routine-last',RT_OUT='rq-routine-out';
const RT_KINDS=[['brief','Morning brief','Classes, to-dos and tests today'],['week','This week','Tests, projects and to-dos in the next 7 days'],['mail','My email','What matters in your newest emails'],['ask','Ask Revi','Your own question, answered by the AI you picked']];
const RT_DAYS=[['daily','Every day'],['weekdays','Weekdays'],['0','Sun'],['1','Mon'],['2','Tue'],['3','Wed'],['4','Thu'],['5','Fri'],['6','Sat']];
let rtDraft=null,rtBusy='';
const rtList=()=>{const l=ls.get(RT_KEY,[]);return Array.isArray(l)?l.filter(r=>r&&r.id&&RT_KINDS.some(k=>k[0]===r.kind)):[]};
const rtSave=l=>ls.set(RT_KEY,l);
const rtMailOK=()=>!!window.gmailBox?.allowed?.();
const rtKind=k=>RT_KINDS.find(x=>x[0]===k)||RT_KINDS[0];
const rtDayLabel=d=>(RT_DAYS.find(x=>x[0]===String(d))||RT_DAYS[0])[1];
const rtToday=d=>{const w=d.getDay();return r=>r.days==='daily'||r.days==='weekdays'&&w>0&&w<6||String(r.days)===String(w)};
const rtMins=t=>{const m=/^(\d{1,2}):(\d{2})$/.exec(t||'');return m?+m[1]*60+ +m[2]:-1};
const rtTitle=r=>r.kind==='ask'?(String(r.text||'').slice(0,60)||'Ask Revi'):rtKind(r.kind)[1];
const rtWhen=r=>`${rtDayLabel(r.days)} · ${ntFmtTime12?.(r.time)||r.time}`;
/* the answer for one routine. Brief and week need no AI */
async function rtRun(r){
  const t=window.aiBridge?.today?.()||{},line=a=>a.filter(Boolean).join('\n');
  if(r.kind==='brief'){
    const c=(t.classes||[]).map(x=>`• ${x.at||x.time} ${x.name}${x.room?' · '+x.room:''}`),today=ntTodayIso(),n=(t.notes||[]).filter(x=>x.day&&x.day<=today).slice(0,6).map(x=>`• ${x.text}${x.time?' · '+x.time:''}`),nx=(t.next||[]).slice(0,3).map(x=>`• ${x.title} · ${x.days===0?'today':x.days===1?'tomorrow':'in '+x.days+' days'}`);
    return line([c.length?'Classes today\n'+c.join('\n'):'No classes today.',n.length?'To do today\n'+n.join('\n'):'',nx.length?'Coming up\n'+nx.join('\n'):''].filter(Boolean).map(s=>s+'\n'));
  }
  if(r.kind==='week'){
    const end=new Date();end.setDate(end.getDate()+7);const lim=end.toISOString().slice(0,10),today=ntTodayIso();
    const nx=(t.next||[]).filter(x=>x.days<=7).map(x=>`• ${x.title} · ${x.days===0?'today':x.days===1?'tomorrow':'in '+x.days+' days'}`),n=(t.notes||[]).filter(x=>x.day&&x.day>=today&&x.day<=lim).slice(0,8).map(x=>`• ${x.text} · ${x.day}`);
    return nx.length||n.length?line([nx.length?'Tests and projects\n'+nx.join('\n')+'\n':'',n.length?'To-dos\n'+n.join('\n'):'']):'Nothing due in the next 7 days.';
  }
  if(r.kind==='mail'){
    if(!rtMailOK())return 'Email routines are not available for this account.';
    if(!window.gmailBox.on())throw {nice:'Connect Gmail in Alerts → Routines first. Google allows an hour at a time.'};
    return await window.gmailBox.tell()||'No answer from LM Studio. Is it running?';
  }
  const q=String(r.text||'').trim();if(!q)return 'This routine has no question.';
  const a=await window.aiBridge.ask([{role:'user',content:q+'\n\nAnswer in simple English, short.'}]);
  return String(a?.text??a??'').trim()||'No answer. Check your AI in Settings → AI.';
}
async function rtDo(r,auto){
  if(rtBusy)return;rtBusy=r.id;rtRefresh();
  let body,ok=true;try{body=await rtRun(r)}catch(e){ok=false;body=e?.nice||e?.detail||e?.message||'Could not run. Try again.'}
  rtBusy='';const out=[{id:r.id,title:rtTitle(r),body:String(body).slice(0,4000),at:Date.now(),ok},...(ls.get(RT_OUT,[])||[]).filter(x=>x&&x.at)].slice(0,20);ls.set(RT_OUT,out);
  if(auto)void ntFireBrowserNotif?.(rtTitle(r),String(body).replace(/\s+/g,' ').slice(0,160),{tag:'rt-'+r.id});
  rtRefresh();
}
/* runs what is due: today's routines whose time has passed, once a day, up to 12 hours late */
function rtCheck(){
  if(typeof ENTERED!=='undefined'&&!ENTERED||signedOutVisitor?.())return;
  const now=new Date(),m=now.getHours()*60+now.getMinutes(),day=ntTodayIso(),last=ls.get(RT_LAST,{})||{},due=rtList().filter(r=>r.on!==false&&rtToday(now)(r)).filter(r=>{const t=rtMins(r.time);return t>=0&&m>=t&&m-t<720&&last[r.id]!==day});
  if(!due.length||rtBusy)return;const r=due[0];last[r.id]=day;ls.set(RT_LAST,last);void rtDo(r,true).then(()=>setTimeout(rtCheck,1500));
}
setInterval(rtCheck,60000);setTimeout(rtCheck,6000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(rtCheck,1500)});
let rtRedraw=null;const rtRefresh=()=>{if(rtRedraw&&document.getElementById('nt-modal'))rtRedraw()};
function rtHTML(){
  const l=rtList(),seen=new Set(),ids=new Set(l.map(r=>r.id)),out=(ls.get(RT_OUT,[])||[]).filter(o=>!seen.has(o.id)&&seen.add(o.id)).filter(rtFresh(ids)).slice(0,3),kinds=RT_KINDS.filter(k=>k[0]!=='mail'||rtMailOK()),d=rtDraft;
  const res=out.length?`<ul class="rt-out">${out.map(o=>`<li${o.ok===false?' class="bad"':''}><b>${esc(o.title)}</b><small>${esc(new Date(o.at).toLocaleString('en-GB',{weekday:'short',hour:'numeric',minute:'2-digit'}))}</small><p>${esc(o.body).replace(/\n/g,'<br>')}</p></li>`).join('')}</ul>`:'';
  const rows=l.length?`<ul class="rt-list">${l.map(r=>`<li><span class="rt-b"><b>${esc(rtTitle(r))}</b><small>${esc(rtWhen(r))}</small></span>
    <button type="button" class="chip" data-rt="run" data-v="${esc(r.id)}"${rtBusy?' disabled':''}>${rtBusy===r.id?'Running…':'Run now'}</button>
    <input type="checkbox" role="switch" class="nt-sw" data-rt="on" data-v="${esc(r.id)}" aria-label="${esc(rtTitle(r))} on"${r.on!==false?' checked':''}>
    <button type="button" class="ov-mx rt-x" data-rt="del" data-v="${esc(r.id)}" aria-label="Delete ${esc(rtTitle(r))}">✕</button></li>`).join('')}</ul>`:'<p class="mut rt-none">No routines yet. Add one and Revi does it by itself at that time.</p>';
  const form=d?`<div class="rt-form">
    <div class="nt-add-meta" role="group" aria-label="What">${kinds.map(([k,n])=>`<button type="button" class="chip${d.kind===k?' on':''}" data-rt="kind" data-v="${k}" aria-pressed="${d.kind===k}">${n}</button>`).join('')}</div>
    <small class="mut">${esc(rtKind(d.kind)[2])}</small>
    ${d.kind==='ask'?`<input type="text" class="inp" id="rt-text" maxlength="300" placeholder="e.g. Give me one tip to study better" value="${esc(d.text||'')}">`:''}
    <div class="rt-when"><select id="rt-days" aria-label="Which days">${RT_DAYS.map(([k,n])=>`<option value="${k}"${String(d.days)===k?' selected':''}>${n}</option>`).join('')}</select><input type="time" id="rt-time" value="${esc(d.time)}" aria-label="Time"></div>
    <div class="row" style="gap:8px"><button type="button" class="btn" data-rt="save">Save routine</button><button type="button" class="chip" data-rt="cancel">Cancel</button></div>
  </div>`:`<button type="button" class="rt-add" data-rt="new">+ Add routine</button>`;
  const mail=rtMailOK()&&l.some(r=>r.kind==='mail')?'<div class="rt-mail"><b>Gmail</b><div id="rt-gm"></div></div>':'';
  return `<div class="rt-wrap">${res}${rows}${form}${mail}<p class="mut rt-foot">Routines run while LockInLah is open, or the next time you open it that day.</p></div>`;
}
/* old answers and errors that no longer matter stay out of the way */
const rtFresh=ids=>o=>{const age=Date.now()-o.at,r=rtList().find(x=>x.id===o.id);if(!ids.has(o.id)||age>864e5)return false;if(o.ok!==false)return true;return age<216e5&&!(r?.kind==='mail'&&window.gmailBox?.on?.())};
/* Alerts calls this after it draws the Routines tab */
function rtFill(bd,render){
  rtRedraw=render;const list=bd.querySelector('.nt-list');if(!list)return;
  list.outerHTML=rtHTML();bd.querySelector('.ov-mfoot')?.remove();
  const g=bd.querySelector('#rt-gm');if(g&&window.gmailBox)window.gmailBox.mount(g);
}
function rtClick(e,render){
  const b=e.target.closest('[data-rt]');if(!b||b.disabled)return;const a=b.dataset.rt,v=b.dataset.v,l=rtList();
  const keep=()=>{if(!rtDraft)return;rtDraft.text=document.getElementById('rt-text')?.value??rtDraft.text;rtDraft.days=document.getElementById('rt-days')?.value||rtDraft.days;rtDraft.time=document.getElementById('rt-time')?.value||rtDraft.time};
  if(a==='new'){rtDraft={kind:'brief',days:'daily',time:'07:30',text:''};render()}
  else if(a==='cancel'){rtDraft=null;render()}
  else if(a==='kind'){keep();rtDraft.kind=v;if(v==='week'&&rtDraft.days==='daily'){rtDraft.days='0';rtDraft.time='20:00'}render()}
  else if(a==='save'){keep();const d=rtDraft;if(d.kind==='ask'&&!String(d.text).trim()){document.getElementById('rt-text')?.focus();return}if(rtMins(d.time)<0){document.getElementById('rt-time')?.focus();return}
    const id='rt'+Date.now().toString(36),now=new Date();if(rtToday(now)(d)&&now.getHours()*60+now.getMinutes()>=rtMins(d.time)){const last=ls.get(RT_LAST,{})||{};last[id]=ntTodayIso();ls.set(RT_LAST,last)}
    rtSave([...l,{id,kind:d.kind,text:d.kind==='ask'?String(d.text).trim():'',days:d.days,time:d.time,on:true}]);rtDraft=null;render()}
  else if(a==='del'){rtSave(l.filter(r=>r.id!==v));render()}
  else if(a==='run'){const r=l.find(x=>x.id===v);if(r)void rtDo(r,false)}
  else if(a==='on'){rtSave(l.map(r=>r.id===v?{...r,on:b.checked}:r))}
}
