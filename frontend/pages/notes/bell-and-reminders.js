const NT_BELL_KEY='amlq-nt-bell';
function ntUnreadAlertCount(){
  const m=ls.get(NT_BELL_KEY,'all');
  const upd=typeof getUnreadUpdates==='function'?getUnreadUpdates().length:0;
  const dq=dqMin()&&typeof dailyQuizStatus==='function'?dailyQuizStatus():null;
  const dqCnt=dq&&dq.remaining>0&&(m==='all'||m==='rem')?1:0;
  return (m==='all'||m==='tt'?ntUpcomingTimetable().length:0)+(m==='all'||m==='notes'?ntUpcomingNotes().length:0)+upd+dqCnt;
}
function ntPendingCount(){
  const tod=ntTodayIso(),tmr=ntTmrIso();
  const items=ntLoad().filter(x=>!x.done&&(x.day===tod||x.day===tmr)).length;
  const ttItems=ntLinkTT()?[...ntTimetableForDay(tod),...ntTimetableForDay(tmr)].filter(e=>!ovIsDone(e)).length:0;
  return items+ttItems;
}
function ntRefreshBell(){document.querySelectorAll('[data-a="nt-open"]').forEach(x=>{const n=ntUnreadAlertCount();x.querySelector('.nt-dot')?.remove();if(n)x.insertAdjacentHTML('beforeend',`<span class="nt-dot">${n>99?'99+':n}</span>`)})}
function ntBellBtnHTML(icon='🔔'){
  const n=ntUnreadAlertCount();
  return `<button type="button" class="btn alt ov-hico" data-a="nt-open" title="Alerts &amp; notifications" aria-label="Alerts and notifications">${icon}${n?`<span class="nt-dot">${n>99?'99+':n}</span>`:''}</button>`;
}
function ntBeep(){
  try{
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    const c=new AC(),o=c.createOscillator(),g=c.createGain();
    o.type='sine';o.frequency.setValueAtTime(660,c.currentTime);o.frequency.exponentialRampToValueAtTime(880,c.currentTime+0.12);
    g.gain.setValueAtTime(0.08,c.currentTime);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+0.28);
    o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+0.3);
    setTimeout(()=>c.close().catch(()=>{}),450);
  }catch{}
}
function ntShowPop(item){
  document.getElementById('nt-pop')?.remove();
  const el=document.createElement('div');
  el.id='nt-pop';el.className='nt-pop';el.setAttribute('role','alert');
  el.innerHTML=`<div class="nt-pop-h"><b>${item.src==='Timetable'?'📅 Timetable Alert':'🔔 Reminder'}</b><button type="button" class="ov-mx" data-ntp="close" aria-label="Dismiss" style="width:26px;height:26px">✕</button></div>
    <p>${esc(item.text)}</p>
    <div class="nt-pop-acts">
      ${item.src==='Timetable'?'<button type="button" class="btn" data-ntp="tt">Open Timetable</button>':item.id?'<button type="button" class="chip" data-ntp="snooze">Snooze 15m</button><button type="button" class="btn" data-ntp="done">✓ Done</button>':''}
      <button type="button" class="chip" data-ntp="close">Dismiss</button>
    </div>`;
  document.body.append(el);
  ntBeep();
  const auto=setTimeout(()=>el.remove(),15000);
  el.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-ntp]');if(!b)return;
    clearTimeout(auto);
    const act=b.dataset.ntp;
    if(act==='tt'){el.remove();timetablePage();return}
    if(act==='done'&&item.id){
      ntSave(ntLoad().map(x=>x.id===item.id?{...x,done:true,notified:true}:x));
      if(VIEW==='overview')overviewPage();
    }else if(act==='snooze'&&item.id){
      const d=new Date(Date.now()+15*60000);
      const hh=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
      ntSave(ntLoad().map(x=>x.id===item.id?{...x,day:ovIso(d),time:hh,notified:false}:x));
      fileResult('Reminder','Snoozed for 15 minutes.');
    }
    el.remove();
  });
}
async function ntFireBrowserNotif(title,body,opts={}){
  if(!('Notification' in window)||Notification.permission!=='granted')return false;
  const payload={
    body,
    icon:'./icons/icon-192.png',
    badge:'./icons/badge-96.png',
    tag:opts.tag||'lockinlah-reminder',
    renotify:false,
    vibrate:[160,80,160],
    data:{open:opts.open||'notifs'}
  };
  /* Prefer ServiceWorkerRegistration.showNotification so Android & installed iOS PWA deliver OS notifications outside the app */
  if('serviceWorker' in navigator){
    try{
      if(appInstall?.worker)await appInstall.worker;
      const reg=await navigator.serviceWorker.getRegistration();
      if(reg?.active){
        const channel=new MessageChannel();
        const handled=await new Promise(resolve=>{
          const timeout=setTimeout(()=>{channel.port1.close();resolve(false)},2500);
          channel.port1.onmessage=event=>{clearTimeout(timeout);channel.port1.close();resolve(event.data===true)};
          reg.active.postMessage({type:'show-reminder',title,...payload,open:payload.data.open},[channel.port2]);
        });
        if(handled)return true;
        await reg.showNotification(title,payload);
        return true;
      }
    }catch{}
  }
  try{new Notification(title,{body,icon:'./icons/icon-192.png',tag:payload.tag});return true}catch{return false}
}
const NT_LEAD_KEY='amlq-nt-reminder-times',NT_LEGACY_LEAD_KEY='amlq-nt-leads',NT_SENT_KEY='amlq-nt-sent-v2';
const NT_PUSH_URL_KEY='amlq-push-worker-url',NT_PUSH_DEFAULT_URL='https://lockinlah-push.qiqi-kjqkjq.workers.dev';
const NT_VAPID_PUB='BGVo1ozX5giTQEo2NSMMX8am9QZeIIbBv1Sd2dlueahtd5tGpGSRW1A6aU2CjKPQaaCdsDdp8sVQEjDM_fCxS3s';
function ntPushUrl(){return String(ls.get(NT_PUSH_URL_KEY,NT_PUSH_DEFAULT_URL)||'').trim().replace(/\/+$/,'')}
function ntB64uToU8(b64u){
  const s=String(b64u).replace(/-/g,'+').replace(/_/g,'/');
  const pad=s+'='.repeat((4-s.length%4)%4);
  const bin=atob(pad);
  const out=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
  return out;
}
const dqNotifKey=day=>`dq@${day}@09:00@0`;
function ntBuildPushSchedule(){
  const nowMs=Date.now(),leads=ntLeadMins(),out=[];
  const pushFor=(uid,title,sub,dateIso,timeStr,openDest)=>{
    if(!dateIso)return;
    for(const {lead:lm,fire:fireAt} of ntReminderTimes(dateIso,timeStr,leads)){
      if(fireAt<nowMs-60000||fireAt>nowMs+30*86400000)continue;
      const lbl=ntLeadLabel(lm);
      const body=`${title}${timeStr?' · '+(timeStr==='23:59'?'23:59':ntFmtTime12(timeStr)||timeStr):''}${sub?' ('+sub+')':''}`;
      out.push({key:`${uid}@${dateIso}@${timeStr||'09:00'}@${lm}`,fireAt,title:`LockInLah · ${lbl}`,body,open:openDest});
    }
  };
  for(const it of ntLoad()){if(!it.done&&it.day)pushFor('n-'+it.id,it.text,'My Note',it.day,it.time||'','notifs')}
  if(ntLinkTT()&&ls.get(REMINDERS,true)){
    for(const e of ntUpcomingTimetable()){
      if(ovIsDone(e)||!e.date)continue;
      pushFor('t-'+(e._pid||'')+'-'+(e.id||e.title),e.title,`${e._pname?e._pname+' · ':''}${OV_KINDS[e.kind]||'Event'}`,e.date,e.time||'','timeline');
    }
  }
  /* daily quiz: 9:00 AM on the next 7 days; today is left out once it is done */
  try{const dq=dqMin()&&typeof dailyQuizStatus==='function'?dailyQuizStatus():null;
    if(dq?.total)for(let i=0;i<7;i++){const at=new Date();at.setDate(at.getDate()+i);at.setHours(9,0,0,0);if(at.getTime()<nowMs||(!i&&!dq.remaining))continue;
      const day=`${at.getFullYear()}-${String(at.getMonth()+1).padStart(2,'0')}-${String(at.getDate()).padStart(2,'0')}`;
      out.push({key:dqNotifKey(day),fireAt:at.getTime(),title:`🔥 Daily Quiz`,body:'Your daily quiz is ready. Tap to start.',open:'daily-quiz'})}}catch{}
  return out.sort((a,b)=>a.fireAt-b.fireAt).slice(0,120);
}
let NT_PUSH_SYNC_T=null;
async function ntSyncBackgroundPush(force=false){
  const base=ntPushUrl();
  if(!base||!('serviceWorker' in navigator)||!('PushManager' in window))return {ok:false,reason:'unconfigured'};
  if(!('Notification' in window)||Notification.permission!=='granted')return {ok:false,reason:'perm'};
  try{
    if(appInstall?.worker)await appInstall.worker;
    const reg=await navigator.serviceWorker.getRegistration();
    if(!reg?.pushManager)return {ok:false,reason:'no-sw'};
    let sub=await reg.pushManager.getSubscription();
    if(!sub){
      sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ntB64uToU8(NT_VAPID_PUB)});
    }
    const idTok=SY.user&&!SY.user.isAnonymous?await SY.user.getIdToken():'';
    if(!idTok)return {ok:false,reason:'not-signed-in'};
    const items=ntBuildPushSchedule();
    /* Each send is a KV write on the free plan (1,000/day): only send when the schedule changed, or once every 6 h. */
    const sig=sub.endpoint+'|'+JSON.stringify(items),last=ls.get('amlq-push-last',{});
    if(!force&&last.sig===sig&&Date.now()-(last.at||0)<6*3600000)return {ok:true,count:items.length,skipped:true};
    const res=await fetch(base+'/subscribe',{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+idTok},
      body:JSON.stringify({subscription:sub.toJSON(),items})
    });
    const j=await res.json().catch(()=>({}));
    if(res.ok&&j.ok)ls.set('amlq-push-last',{sig,at:Date.now()});
    return {ok:res.ok&&!!j.ok,count:j.count??items.length,status:res.status};
  }catch(e){return {ok:false,reason:e?.message||'error'}}
}
function ntQueuePushSync(){
  clearTimeout(NT_PUSH_SYNC_T);
  NT_PUSH_SYNC_T=setTimeout(()=>{ntSyncBackgroundPush().catch(()=>{})},1500);
}
const NT_LEAD_OPTS=[[0,'At event time'],[15,'15 minutes before'],[60,'1 hour before'],[180,'3 hours before'],['today','On the day at 9 AM or earlier'],[1440,'1 day before'],[2880,'2 days before']];
function ntLeadMins(){
  const raw=ls.get(NT_LEAD_KEY,null);
  const valid=Array.isArray(raw)?NT_LEAD_OPTS.map(([v])=>v).filter(v=>raw.includes(v)):[];
  if(valid.length)return valid;
  const previous=ls.get(NT_LEGACY_LEAD_KEY,null);
  return Array.isArray(previous)&&previous.length===1&&NT_LEAD_OPTS.some(([v])=>v===previous[0])?previous:[60];
}
function ntReminderTimes(date,time,leads){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return [];
  const [yy,mm,dd]=date.split('-').map(Number),chk=new Date(yy,mm-1,dd);
  if(chk.getFullYear()!==yy||chk.getMonth()!==mm-1||chk.getDate()!==dd)return [];
  const t=time?String(time).trim():'';
  if(t){const tm=/^(\d{2}):(\d{2})$/.exec(t);if(!tm||Number(tm[1])>23||Number(tm[2])>59)return []}
  const due=new Date(date+'T'+(t||'09:00')+':00').getTime();
  if(!Number.isFinite(due))return [];
  const byTime=new Map();
  for(const lead of leads){
    const fire=lead==='today'?Math.min(due,new Date(date+'T09:00:00').getTime()):due-lead*60000;
    if(!byTime.has(fire))byTime.set(fire,{lead,fire});
  }
  return [...byTime.values()].sort((a,b)=>b.fire-a.fire);
}
function ntLeadLabel(mins){
  if(mins==='today')return 'Today';
  if(mins<=0)return 'Due now';
  if(mins<60)return `In ${mins} min`;
  if(mins<1440)return `In ${Math.round(mins/60)} hr${mins>=120?'s':''}`;
  const d=Math.round(mins/1440);
  return `In ${d} day${d===1?'':'s'}`;
}
function ntCheckReminders(){
  if(!ENTERED||VIEW==='gate')return;
  try{const tod=ntTodayIso(),h=new Date().getHours(),open=ntLoad().filter(x=>!x.done&&((x.day&&x.day<tod)||(!x.day&&(x.createdAt||0)<Date.now()-864e5)));
    if(h>=9&&open.length&&ls.get('amlq-nt-nudge','')!==tod){ls.set('amlq-nt-nudge',tod);void ntFireBrowserNotif(open.length===1?'1 note still open':open.length+' notes still open','Finished any? Tick them done: '+open.slice(0,3).map(x=>x.text).join(', ')+(open.length>3?'…':''),{tag:'lil-nt-nudge',open:'note'})}}catch{}
  try{const tod=ntTodayIso(),h=new Date().getHours(),dq=dqMin()&&typeof dailyQuizStatus==='function'?dailyQuizStatus():null;
    if(h>=9&&dq&&dq.remaining>0&&ls.get('amlq-dq-nudge','')!==tod){ls.set('amlq-dq-nudge',tod);void ntFireBrowserNotif(`🔥 Daily Quiz (${dq.remaining} module${dq.remaining===1?'':'s'} left)`,`Keep your ${dq.streak?dq.streak+'-day ':'learning '}streak alive! Tap to start ${dq.modulesLeft[0]?.name||'today\'s quiz'}.`,{tag:'rem-'+dqNotifKey(tod),open:'daily-quiz'})}}catch{}
  const nowMs=Date.now();
  const leads=ntLeadMins();
  const sentObj=ls.get(NT_SENT_KEY,{});
  const sent=sentObj&&typeof sentObj==='object'?{...sentObj}:{};
  let sentChanged=false;
  const cutoff=nowMs-14*86400000;
  for(const k of Object.keys(sent)){if((sent[k]||0)<cutoff){delete sent[k];sentChanged=true}}
  const checkItem=(uid,title,sub,dateIso,timeStr,openDest,popObj)=>{
    if(!dateIso)return;
    const prefix=`${uid}@${dateIso}@${timeStr||'09:00'}@`;
    if(leads.length===1&&Object.keys(sent).some(key=>key.startsWith(prefix)))return;
    const due=ntReminderTimes(dateIso,timeStr,leads).filter(({fire})=>nowMs>=fire&&nowMs<=fire+12*3600000);
    if(!due.length)return;
    const key=prefix+due[0].lead;
    if(sent[key])return;
    due.forEach(({lead})=>{sent[prefix+lead]=nowMs});
    sentChanged=true;
    const lbl=ntLeadLabel(due[0].lead);
    const body=`${title}${timeStr?' · '+(timeStr==='23:59'?'23:59':ntFmtTime12(timeStr)||timeStr):''}${sub?' ('+sub+')':''}`;
    ntPushLog(lbl,body,openDest==='timeline'?'Timetable':'Reminder');
    ntFireBrowserNotif(`LockInLah · ${lbl}`,body,{tag:'rem-'+key,open:openDest})
      .then(delivered=>{if(!delivered)ntShowPop(popObj||{text:body})});
  };
  /* My Notes */
  const list=ntLoad();
  for(const it of list){
    if(it.done||!it.day)continue;
    checkItem('n-'+it.id,it.text,'My Note',it.day,it.time||'','notifs',it);
  }
  /* Linked Timetable alerts */
  if(ntLinkTT()&&ls.get(REMINDERS,true)){
    const ttList=ntUpcomingTimetable();
    for(const e of ttList){
      if(ovIsDone(e)||!e.date)continue;
      const sub=`${e._pname?e._pname+' · ':''}${OV_KINDS[e.kind]||'Event'}`;
      checkItem('t-'+(e._pid||'')+'-'+(e.id||e.title),e.title,sub,e.date,e.time||'','timeline',{src:'Timetable',text:`${e._pname?e._pname+': ':''}${e.title}`});
    }
  }
  if(sentChanged)ls.set(NT_SENT_KEY,sent);
  ntQueuePushSync();
}
setInterval(ntCheckReminders,30000);
/* Selecting text inside a dialog and letting go outside must not close it. */
let DLG_DOWN=null;document.addEventListener('pointerdown',e=>{DLG_DOWN=e.target},true);
document.addEventListener('click',e=>{const d=DLG_DOWN;DLG_DOWN=null;if(!d||d===e.target||!(d instanceof Element))return;const box=d.closest('[role=dialog],.ov-mcard,.modal,.mcard');if(box&&!box.contains(e.target)){e.stopImmediatePropagation();e.preventDefault()}},true);
const ntGrow=t=>{if(!t||CSS.supports?.('field-sizing','content'))return;t.style.height='auto';t.style.height=Math.min(t.scrollHeight+2,innerHeight*0.6)+'px'};
document.addEventListener('input',e=>{if(e.target.matches?.('.nt-det-ta'))ntGrow(e.target)});
new MutationObserver(records=>{
  const fit=t=>{if(!t.dataset.g){t.dataset.g=1;ntGrow(t)}};
  for(const record of records)for(const node of record.addedNodes){
    if(node.nodeType!==1||!node.isConnected)continue;
    if(node.matches('.nt-det-ta'))fit(node);
    else node.querySelectorAll('.nt-det-ta').forEach(fit);
  }
}).observe(document.body,{childList:true,subtree:true});
/* Daily class alerts: first class in 1 hr, recess in 5 min, next class in 10 min. */
const CLS_NOTIF='amlq-cls-notif',CLS_SENT='amlq-cls-sent';
function clsNotifOn(){return ls.get(CLS_NOTIF,false)===true&&'Notification' in window&&Notification.permission==='granted'}
function clsCheck(){
  if(!clsNotifOn())return;
  const now=new Date(),iso=ovIso(now),mins=now.getHours()*60+now.getMinutes();
  let info;try{info=ovDayScheduleData(iso)}catch{return}
  if(!info||info.isBreak)return;
  const items=info.timeline.filter(x=>x.span&&!x.isHbl),sent=ls.get(CLS_SENT,{}),today=sent.d===iso?sent:{d:iso,k:[]};
  const fmt=m=>ovFmtMin(m,TT.use24);
  const first=items.find(x=>x.type!=='brk');
  for(const x of items){
    let lead,title,body;
    if(x.type==='brk'){lead=5;title='Recess in 5 min';body=`${x.title} ${fmt(x.span.s)} – ${fmt(x.span.e)}`}
    else if(x===first){lead=60;title=`${x.mod} starts in 1 hour`;body=`First class at ${fmt(x.span.s)}${ovClassRoom(x)?' · '+ovClassRoom(x):''}. Time to get up and get ready!`}
    else{lead=10;title=`${x.mod} starts in 10 min`;body=`Next class at ${fmt(x.span.s)}${ovClassRoom(x)?' · '+ovClassRoom(x):''}.`}
    const at=x.span.s-lead,key=x.type+':'+x.span.s;
    if(mins>=at&&mins<x.span.s&&!today.k.includes(key)){today.k.push(key);ls.set(CLS_SENT,today);void ntFireBrowserNotif(title,body,{tag:'lil-cls-'+key,open:'overview'})}
  }
}
setInterval(clsCheck,30000);setTimeout(clsCheck,3000);
async function clsNotifToggle(){
  if(clsNotifOn()){ls.set(CLS_NOTIF,false)}
  else{let p='denied';try{p=await Notification.requestPermission()}catch{}ls.set(CLS_NOTIF,p==='granted');reminderMessage=p==='granted'?'Class alerts are on.':'Allow notifications for LockInLah in your browser settings.'}
  if(VIEW==='settings')settings();else if(VIEW==='overview')overviewPage();
}
setTimeout(()=>{if(ENTERED)ntCheckReminders()},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ENTERED)ntCheckReminders()});
function ntNotifBarHTML(inSettings=false){
  const nPerm='Notification' in window?Notification.permission:'unsupported';
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent);
  const isStandalone=window.matchMedia?.('(display-mode: standalone)')?.matches||navigator.standalone===true;
  if(nPerm==='granted'||nPerm==='unsupported')return '';
  if(nPerm==='denied'&&!inSettings)return '';
  return `<div class="nt-bar">
    <div class="nt-bar-l">${
      nPerm==='denied'?'<span class="mut">Notifications blocked in browser settings</span>'
      :(isIOS&&!isStandalone?'<span>Add to Home Screen for iPhone alerts</span>':'<span>Get alerts even outside the app</span>')
    }</div>
    <div class="nt-bar-r">
      ${nPerm==='default'?'<button type="button" class="btn" style="min-height:30px;padding:3px 11px;font-size:12px;border-radius:8px" data-nt="perm">Enable</button>':''}
    </div>
  </div>`;
}
function ntPrioCls(iso){
  const d=ovIn(iso);
  if(d<=1)return ' urg';
  if(d<=4)return ' soon';
  return '';
}
function ntOpenModal(startFilter='all'){
  document.getElementById('nt-bd')?.remove();
  const bd=document.createElement('div');bd.id='nt-bd';bd.className='ov-mbd';
  let tab=['all','tt','notes','rem','rt'].includes(startFilter)?startFilter:ls.get(NT_BELL_KEY,'all');
  let showCfg=false, multiple=ntLeadMins().length>1;
  const fmtWhen=iso=>{
    const d=ovIn(iso);
    if(d===0)return 'Today';
    if(d===1)return 'Tomorrow';
    if(d===-1)return 'Yesterday';
    if(d<-1)return `${Math.abs(d)}d overdue`;
    if(d>1)return `In ${d} days`;
    return iso;
  };
  const fmtShort=iso=>{try{return new Date(iso+'T00:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(',','')}catch{return iso}};
  const render=()=>{
    const days=ntPopDays(),pauseBrk=ntPauseBreak(),inBrk=ntIsSemBreakToday();
    const ttItems=ntUpcomingTimetable().map(e=>({
      src:'Timetable',kind:String(e.kind||'').toLowerCase(),date:e.date,time:e.time||'',
      title:e.title,
      sub:`${e._pname?e._pname+' · ':''}${OV_KINDS[e.kind]||'Event'}`,
      when:fmtWhen(e.date),dateStr:fmtShort(e.date),
      pid:e._pid||'',eid:e.id||'',color:NEW_DESIGN&&e._pid?ndBook(e._pid,e._pname):''
    }));
    const noteItems=ntUpcomingNotes().map(it=>({
      src:'Note',date:it.day,time:it.time||'',
      title:it.text,
      sub:it.desc?(t=>t.slice(0,70)+(t.length>70?'…':''))(it.desc.replace(/^[\s\-*•#]+/,'')):'My note',
      when:fmtWhen(it.day),dateStr:fmtShort(it.day),
      nid:it.id,color:NEW_DESIGN?ndModule(it.text+' '+(it.desc||'')):''
    }));
    const allItems=[...ttItems,...noteItems].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'99:99').localeCompare(b.time||'99:99'));
    const shown=tab==='tt'?ttItems:tab==='notes'?noteItems:tab==='rem'?[]:allItems;
    const leads=ntLeadMins();
    const unreadUpds=typeof getUnreadUpdates==='function'?getUnreadUpdates():[];
    const dqSt=dqMin()&&typeof dailyQuizStatus==='function'?dailyQuizStatus():null;
    const dqCardHTML=dqSt&&dqSt.remaining>0&&(tab==='all'||tab==='rem')?`<li class="nt-row nt-card-click" data-nt="open-daily" role="button" tabindex="0" style="cursor:pointer;border-left:3px solid #22c55e;background:color-mix(in srgb,#22c55e 8%,var(--bg))">
      <span class="nt-row-ic" aria-hidden="true" style="background:rgba(34,197,94,.16);border-color:rgba(34,197,94,.35);color:#4ade80">🔥</span>
      <div class="nt-row-b">
        <div class="nt-row-top"><b>Daily Quiz</b><span class="nt-tag" style="background:rgba(34,197,94,.18);color:#4ade80;flex:none">${dqSt.remaining} left</span></div>
        <div class="nt-row-sub">${dqSt.streak?`${dqSt.streak}-day streak · `:''}Next: ${esc(dqSt.modulesLeft[0]?.name||'Module')} (${dqMin()} min)</div>
      </div>
      <svg class="nt-row-chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </li>`:'';
    const dqDue=dqSt&&dqSt.remaining>0?1:0,remHTML=tab!=='rem'?'':`<div class="nt-rem">
      <label class="nt-cfg-row"><span><b>Daily quiz reminder</b><small>${dqMin()?'Every day at 9:00 AM until you finish it':'Off'}</small></span><input type="checkbox" role="switch" class="nt-sw" id="nt-dq-on"${dqMin()?' checked':''}></label>
      ${dqMin()?`<div class="nt-add-meta" role="group" aria-label="Quiz length">${DQ_MINS.filter(([m])=>m).map(([m,l])=>`<button type="button" class="chip nt-pre${dqMin()===m?' on':''}" data-nt="set-dq" data-v="${m}" aria-pressed="${dqMin()===m}">${l}</button>`).join('')}</div>`:''}
    </div>`;
    const cnt=n=>n?`<span class="nt-cnt">${n}</span>`:'';
    /* one line for a new version. The pictures are on the What's new page */
    const updCardHTML=dqCardHTML+(unreadUpds.length&&tab==='all'&&typeof ISADMIN!=='undefined'&&ISADMIN?`<li class="nt-row nt-card-click" data-nt="open-features" role="button" tabindex="0"><span class="nt-row-ic" aria-hidden="true">${ic('star')}</span><div class="nt-row-b"><div class="nt-row-top"><b>What’s new in ${esc(unreadUpds[0].v)}</b></div><div class="nt-row-sub">See what changed</div></div><svg class="nt-row-chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></li>`:'');
    bd.innerHTML=`<div class="ov-mcard nt-modal" id="nt-modal" role="dialog" aria-modal="true" aria-label="${showCfg?'Alert settings':'Alerts and notifications'}">
      <div class="ov-mhead">
        <h3 class="nt-head-t">${showCfg?`<button type="button" class="ov-mx nt-cfg-back" data-nt="cfg" title="Back to alerts" aria-label="Back to alerts"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>`:`<span class="nt-head-ic" aria-hidden="true">${ic('bell')}</span>`}<span>${showCfg?'Alert settings':'Alerts'}</span></h3>
        <div class="row" style="gap:6px;align-items:center">
          ${showCfg?'':`<button type="button" class="ov-mx" data-nt="cfg" title="Alert settings" aria-label="Alert settings">${ic('gear')}</button>`}
          <button type="button" class="ov-mx" data-nt="close" aria-label="Close">✕</button>
        </div>
      </div>
      ${ntNotifBarHTML(showCfg)}
      ${showCfg?`<div class="nt-cfg-card nt-cfg2">
        <div class="nt-cfg-grp">
          <span class="nt-cfg-lbl" id="nt-reminder-timing">Reminder timing</span>
          ${multiple?`<div class="nt-add-meta" role="group" aria-labelledby="nt-reminder-timing">${NT_LEAD_OPTS.map(([m,lbl])=>`<button type="button" class="chip nt-pre${leads.includes(m)?' on':''}" data-nt="toggle-lead" data-v="${m}" aria-pressed="${leads.includes(m)}">${lbl}</button>`).join('')}</div>`:`<select id="nt-reminder-time" aria-labelledby="nt-reminder-timing">${NT_LEAD_OPTS.map(([m,lbl])=>`<option value="${m}"${leads[0]===m?' selected':''}>${lbl}</option>`).join('')}</select>`}
          <label class="nt-cfg-row"><span>Remind me more than once${multiple?` <small>${leads.length} picked</small>`:''}</span><input type="checkbox" class="nt-sw" role="switch" id="nt-multiple"${multiple?' checked':''}></label>
        </div>
        <div class="nt-cfg-grp">
          <span class="nt-cfg-lbl">Bell count shows</span>
          <div class="nt-add-meta">${[['all','All'],['tt','Tests'],['notes','Notes'],['rem','Daily quiz']].map(([k,l])=>`<button type="button" class="chip nt-pre${ls.get(NT_BELL_KEY,'all')===k?' on':''}" data-nt="set-bell" data-v="${k}">${l}</button>`).join('')}</div>
          </div>
        <div class="nt-cfg-grp">
          <span class="nt-cfg-lbl">Show classes and tests for the next</span>
          <div class="nt-add-meta">${[[3,'3 days'],[7,'7 days'],[14,'14 days'],[30,'30 days'],[365,'All']].map(([d,lbl])=>`<button type="button" class="chip nt-pre${days===d?' on':''}" data-nt="set-days" data-v="${d}">${lbl}</button>`).join('')}</div>
        </div>
        <div class="nt-cfg-grp">
          <span class="nt-cfg-lbl">Daily quiz reminder</span>
          <div class="nt-add-meta">${DQ_MINS.map(([m,l])=>`<button type="button" class="chip nt-pre${dqMin()===m?' on':''}" data-nt="set-dq" data-v="${m}" aria-pressed="${dqMin()===m}">${l}</button>`).join('')}</div>
        </div>
        <label class="nt-cfg-row nt-cfg-grp"><span>Pause during semester break<small>Weeks 10 and 11</small></span><input type="checkbox" class="nt-sw" role="switch" id="nt-pause-brk"${pauseBrk?' checked':''}></label>
      </div>
      <div class="ov-mfoot">
        <div class="ov-mfoot-r"><button type="button" class="btn" data-nt="cfg">Done</button></div>
      </div>`:`
      <div class="nt-tabs" role="tablist" aria-label="Filter alerts">
        <button type="button" role="tab" aria-selected="${tab==='all'}" class="${tab==='all'?'on':''}" data-nt="atab" data-v="all"><span>All</span>${cnt(allItems.length+unreadUpds.length+(dqCardHTML?1:0))}</button>
        <button type="button" role="tab" aria-selected="${tab==='tt'}" class="${tab==='tt'?'on':''}" data-nt="atab" data-v="tt"><span>Tests</span>${cnt(ttItems.length)}</button>
        <button type="button" role="tab" aria-selected="${tab==='notes'}" class="${tab==='notes'?'on':''}" data-nt="atab" data-v="notes"><span>Notes</span>${cnt(noteItems.length)}</button>
        <button type="button" role="tab" aria-selected="${tab==='rem'}" class="${tab==='rem'?'on':''}" data-nt="atab" data-v="rem"><span>Daily quiz</span>${cnt(dqDue)}</button>
        <button type="button" role="tab" aria-selected="${tab==='rt'}" class="${tab==='rt'?'on':''}" data-nt="atab" data-v="rt"><span>Routines</span></button>
      </div>
      ${remHTML}<ul class="nt-list">${updCardHTML}${tab==='rem'?(updCardHTML?'':`<li class="nt-empty"><span>${!dqMin()?'Daily quiz reminder is off':dqSt?.total?'Daily quiz done for today 🎉':'No daily quiz yet'}</span><small>${!dqMin()?'Turn it on above to see it here and in the bell.':dqSt?.total?'It comes back tomorrow.':'Add questions to a project first.'}</small></li>`):shown.length?shown.map(x=>{const pc=ntPrioCls(x.date);const isProj=x.src==='Timetable'&&(x.kind==='project'||x.kind==='assignment'||x.kind==='lab');const isTest=x.src==='Timetable'&&!isProj;const svgIc=isTest?'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>':isProj?'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>':'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';return `<li class="nt-row nt-card-click${x.src==='Timetable'?(isProj?' tt nt-proj':' tt'):' nt-note'}${pc}" style="cursor:pointer" role="button" tabindex="0" data-nt="${x.src==='Timetable'?'open-ev':'open-nid'}" data-v="${esc(x.src==='Timetable'?x.pid+'|'+x.eid:x.nid||'')}">
        <span class="nt-row-ic" aria-hidden="true">${svgIc}</span>
        <div class="nt-row-b">
          <div class="nt-row-top"><b>${esc(x.title)}</b><span class="nt-tag${pc}" style="flex:none">${NEW_DESIGN?ndTag(x.color):''}${esc(x.when)}</span></div>
          <div class="nt-row-sub">${esc(x.sub)}</div>
          <div class="nt-row-meta"><span style="${pc===' urg'?'color:#f87171':pc===' soon'?'color:#fbbf24':''}">${esc(x.dateStr)}</span>${x.time?`<span>· ${esc(x.time==='23:59'?'23:59':ntFmtTime12(x.time)||x.time)}</span>`:''}</div>
        </div>
        <svg class="nt-row-chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </li>`}).join(''):!updCardHTML?`<li class="nt-empty"><span>${pauseBrk&&inBrk&&tab!=='notes'?'Semester break — paused':'No upcoming '+(tab==='tt'?'tests or projects':tab==='notes'?'notes':'alerts')}</span><small>${pauseBrk&&inBrk&&tab!=='notes'?'Timetable alerts are paused for semester break. Toggle in Alert Settings.':tab==='tt'?`Showing next ${days===365?'all semester':days+' days'} from Timetable.`:tab==='notes'?'Notes with dates appear here automatically.':'Upcoming Timetable deadlines and dated Notes appear here.'}</small></li>`:''}</ul>
      <div class="ov-mfoot">
        ${tab==='tt'?`<button type="button" class="chip" data-nt="open-tt" style="display:inline-flex;align-items:center;gap:6px">${ic('calendar')} Open Timetable</button>`:`<button type="button" class="chip" data-nt="open-note" style="display:inline-flex;align-items:center;gap:6px"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Open Notes</button>`}
      </div>`}
    </div>`;
    if(tab==='rt'&&!showCfg)rtFill(bd,render);
  };
  render();document.body.append(bd);
  bd.addEventListener('click',e=>rtClick(e,render));
  bd.addEventListener('change',ev=>{
    if(ev.target.id==='nt-reminder-time'){
      const choice=NT_LEAD_OPTS.find(([value])=>String(value)===ev.target.value);
      if(choice){ls.set(NT_LEAD_KEY,[choice[0]]);ntQueuePushSync()}
    }
    if(ev.target.id==='nt-multiple'){
      multiple=ev.target.checked;
      if(!multiple){ls.set(NT_LEAD_KEY,[ntLeadMins()[0]]);ntQueuePushSync()}
      render();
    }
    if(ev.target.id==='nt-dq-on'){
      if(ev.target.checked)ls.set(DQ_MIN_KEY,Number(ls.get('amlq-dq-last',5))||5);else{ls.set('amlq-dq-last',dqMin()||5);ls.set(DQ_MIN_KEY,0)}
      render();ntRefreshBell();ntQueuePushSync();bd.querySelector('#nt-dq-on')?.focus();
    }
    if(ev.target.id==='nt-pause-brk'){
      ls.set(NT_BRK_KEY,ev.target.checked);
      render();
      if(VIEW==='overview')overviewPage();
      else if(VIEW==='note')notePage();
    }
  });
  const closeAlerts=()=>{if(typeof hasUnreadUpdate==='function'&&hasUnreadUpdate())markUpdateSeen();bd.remove()};
  bd.addEventListener('click',async ev=>{
    if(ev.target===bd){closeAlerts();return}
    const b=ev.target.closest('[data-nt]');if(!b)return;
    const act=b.dataset.nt;
    if(act==='close'){closeAlerts();return}
    if(act==='open-features'){closeAlerts();helpPage('new');window.scrollTo(0,0);return}
    if(act==='open-daily'){closeAlerts();if(typeof dailyQuizPage==='function'){VIEW='daily-quiz';dailyQuizPage();window.scrollTo(0,0)}return}
    if(act==='cfg'){showCfg=!showCfg;render();return}
    if(act==='push-connect'){
      const inp=bd.querySelector('#nt-push-url');
      const u=(inp?.value||'').trim().replace(/\/+$/,'');
      if(!u){ls.set(NT_PUSH_URL_KEY,'');render();return}
      ls.set(NT_PUSH_URL_KEY,u);
      const r=await ntSyncBackgroundPush(true);
      if(r.ok){
        fileResult('Background Push',`Connected! Synced ${r.count} scheduled reminder${r.count===1?'':'s'}.`);
      }else{
        fileResult('Background Push','Could not connect ('+(r.reason||r.status||'check URL & permissions')+').');
      }
      render();
      return;
    }
    if(act==='toggle-lead'){
      const choice=NT_LEAD_OPTS.find(([value])=>String(value)===b.dataset.v);
      if(!choice)return;
      const m=choice[0],cur=new Set(ntLeadMins());
      if(cur.has(m)){if(cur.size>1)cur.delete(m)}else cur.add(m);
      ls.set(NT_LEAD_KEY,[...cur]);
      render();
      ntCheckReminders();
      ntQueuePushSync();
      return;
    }
    if(act==='set-dq'){ls.set(DQ_MIN_KEY,Number(b.dataset.v)||0);render();ntRefreshBell();ntQueuePushSync();return}
    if(act==='set-bell'){ls.set(NT_BELL_KEY,['all','tt','notes','rem'].includes(b.dataset.v)?b.dataset.v:'all');tab=ls.get(NT_BELL_KEY,'all');render();ntRefreshBell();return}
    if(act==='set-days'){
      ls.set(NT_DAYS_KEY,+b.dataset.v||14);
      render();
      if(VIEW==='overview')overviewPage();
      else if(VIEW==='note')notePage();
      return;
    }
    if(act==='atab'){tab=b.dataset.v||'all';render();return}
    if(act==='open-note'){closeAlerts();notePage();return}
    if(act==='open-tt'){closeAlerts();timetablePage();return}
    if(act==='open-ev'){
      const [pid,eid]=(b.dataset.v||'').split('|');
      closeAlerts();
      if(eid&&typeof ovDetailPage==='function')ovDetailPage(eid,pid||'',VIEW);
      else timetablePage();
      return;
    }
    if(act==='open-nid'){const nid=b.dataset.v;closeAlerts();if(nid)ntOpenDetailModal(nid);else notePage();return}
    if(act==='clear-log'){ls.set(NT_LOG_KEY,[]);render();return}
    if(act==='perm'&&'Notification' in window){
      try{
        const p=await Notification.requestPermission();
        if(p==='granted'){
          ls.set(REMINDERS,true);
          ntQueuePushSync();
        }
      }catch{}
      render();
    }
  });
  const onKey=ev=>{if(ev.key==='Escape'){bd.remove();document.removeEventListener('keydown',onKey)}
    else if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches?.('#nt-modal .nt-row[role=button]')){ev.preventDefault();ev.target.click()}};
  document.addEventListener('keydown',onKey);
}
