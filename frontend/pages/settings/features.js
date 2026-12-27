const REMINDER_OFFER='rq-timeline-reminder-offer';
let reminderMessage='';
const remindersAvailable=()=>appCanInstall()&&'Notification' in window;
function checkTimelineReminders(){ntCheckReminders()}
const FEAT_INFO=[
  ...(NEW_DESIGN?[['areas','Home with parts','Study, Games, Cool stuff and Entertainment each show only their own pages','home','home areas parts choices study games cool stuff entertainment focus menu simple']]:[]),
  ['ai','AI','Revi chat, AI questions & timetable import','bot','ai revi chat gemini openrouter'],
  ['games','Games','Anime Quiz, Chess, Puzzles, K Sing & coins','gamepad','games anime chess puzzles karaoke k sing rhythm'],
  ['manga','Manga','Manga reader, library & offline chapters','book','manga mihon reader cbz chapters'],
  ['obsidian','Obsidian','Sync notes from your Obsidian vault','obsidian','obsidian markdown vault notes'],
  ['story','AI Story','Make a comic or a story with LM Studio or your own AI. In Games','book','ai story comic interactive anime novel']
];
let FEAT_Q='',FEAT_WAIT={};
/* turning a feature on or off needs a reload, so nothing happens until Save */
function featPick(k){
  if(!(k in FEAT))return;
  const on=!(FEAT_WAIT[k]??FEAT[k]);if(on===!!FEAT[k])delete FEAT_WAIT[k];else FEAT_WAIT[k]=on;
  featDraw();document.querySelector(`#feat-grid [data-a=feat][data-v="${k}"]`)?.focus({preventScroll:true});
}
function featBarHTML(){
  const names=on=>FEAT_INFO.filter(([k])=>FEAT_WAIT[k]===on).map(x=>x[1]).join(', '),on=names(true),off=names(false);
  return on||off?`<div class="edit-bar" role="group" aria-label="Save feature changes"><span role="status"><b>${[on&&'Turn on '+esc(on),off&&(on?'turn off ':'Turn off ')+esc(off)].filter(Boolean).join(' and ')}?</b><small>The page reloads when you save.</small></span><button type="button" data-a="feat-cancel">Cancel</button><button type="button" class="go" data-a="feat-save">Save</button></div>`:'';
}
function featDraw(){const g=document.getElementById('feat-grid'),b=document.getElementById('feat-bar');if(g)g.innerHTML=featCardsHTML(featCardList());if(b)b.innerHTML=featBarHTML()}
function featCardList(){
  const autoUpd=updAutoOn(),fSync=folderSyncOn(),canRem=remindersAvailable()&&SY.user&&!SY.user.isAnonymous;
  const remOn=canRem&&ls.get(REMINDERS,false)===true&&Notification.permission==='granted';
  const cards=[
    ...FEAT_INFO.map(([k,name,what,ico,kw])=>({k,name,what,ico,kw,on:FEAT_WAIT[k]??!!FEAT[k],act:'feat',v:k,cfg:k==='areas'&&FEAT.areas&&FEAT.games?'areas':''})),
    {k:'auto-upd',name:'Auto-update',what:'Apply updates automatically when idle',ico:'clock',kw:'auto update reload version',on:autoUpd,act:'upd-auto',v:''},
    {k:'fsync',name:'Folder auto-sync',what:`Tracker & Obsidian local sync (${folderSyncLbl()})`,ico:'folder',kw:'folder auto sync obsidian tracker interval',on:fSync,act:'fsync-on',v:fSync?'0':'1',cfg:'fsync'},
    {k:'onboard',name:'Linked folders',what:'See and manage all your linked folders (Files, Tracker, Timetable, AI Notes) in one place',ico:'folder',kw:'onboarding setup link folders wizard ai notes my_notes linked manage local',on:false,act:'open-onboard',v:'',btnLabel:'Manage'},
    {k:'music',name:'Music & bar',what:`Bar (${musicBarBgPct()}% bg / ${musicBarPct()}%) & connections`,ico:'music',kw:'music player bar opacity transparent spotify laptop',on:false,act:'feat-cfg',v:'music',btnLabel:'Options'},
    ...(canRem?[
      {k:'rem',name:'Timetable reminders',what:'Notify at times set in Alert Settings',ico:'bell',kw:'timetable reminders notification alert',on:remOn,act:'timeline-reminders',v:''},
      {k:'cls-rem',name:'Class alerts',what:'Wake-up, recess & next class alerts',ico:'calendar',kw:'class alerts school recess wake up',on:clsNotifOn(),act:'cls-notif',v:''}
    ]:[])
  ];
  if(FEAT.games&&!window.tcgLuck&&!featuresSettings.tcg){featuresSettings.tcg=1;loadGroup('tcg').then(()=>{if(VIEW==='settings')settings()},()=>{})}
  if(FEAT.games&&window.tcgLuck)cards.push({k:'tcgluck',name:'Pocket TCG luck',what:'Better cards for more coins',ico:'star',kw:'pocket tcg pokemon pack luck hit rate chance coins',pick:'tcg-luck',opts:tcgLuck.list(),val:tcgLuck.get()});
  if(bonusQuizOwner())cards.push({k:'swf',name:'Smart Watch Folder',what:'When to ask before it opens',ico:'film',kw:'smart watch folder confirmation ask prompt',pick:'swf-prompt-mode',opts:SWF_PROMPT_OPTIONS,val:swfPromptMode()});
  return cards;
}
function featCardsHTML(cards){
  const q=FEAT_Q.trim().toLowerCase();
  const shown=q?cards.filter(c=>(c.name+' '+c.what+' '+c.kw).toLowerCase().includes(q)):cards;
  return shown.length?shown.map(c=>{
    if(c.pick)return `<div class="feat-card"><div class="feat-card-h">${ic(c.ico)}<h4><label for="${c.pick}">${esc(c.name)}</label></h4></div><p>${esc(c.what)}</p><div class="feat-card-acts"><select id="${c.pick}">${c.opts.map(([v,t])=>`<option value="${v}"${v===c.val?' selected':''}>${t}</option>`).join('')}</select></div></div>`;
    const isAction=!!c.btnLabel;                 // Open / Options etc. vs a real On/Off toggle
    const btnCls=isAction?'chip feat-sw feat-action':('feat-sw feat-toggle '+(c.on?'on':'off'));
    const btnInner=isAction?esc(c.btnLabel):`<span class="feat-dot" aria-hidden="true"></span><span>${c.on?'On':'Off'}</span>`;
    return `<div class="feat-card"><div class="feat-card-h">${ic(c.ico)}<h4 title="${esc(c.name)}">${esc(c.name)}</h4></div><p>${esc(c.what)}</p><div class="feat-card-acts"><button type="button" class="${btnCls}" ${isAction?'':`aria-pressed="${c.on}" role="switch" aria-checked="${c.on}"`} data-a="${c.act}"${c.v?` data-v="${c.v}"`:''} aria-label="${esc(c.name)}: ${c.btnLabel||(c.on?'on':'off')}">${btnInner}</button>${c.cfg?`<button type="button" class="chip feat-opt" data-a="feat-cfg" data-v="${c.cfg}" title="${esc(c.name)} options" aria-label="${esc(c.name)} options">${ic('gear')}</button>`:''}</div></div>`;
  }).join(''):`<div class="feat-empty">No features matching “${esc(FEAT_Q)}”.</div>`;
}
function featuresSettings(){
  return `<div class="gap"></div><section class="zone"><div class="feat-top"><div><h3 style="margin:0 0 2px">Features</h3><p class="mut" style="margin:0;font-size:12.5px">Turn parts of the app on or off on this device.</p></div><div class="feat-search">${ic('search')}<input id="feat-search" type="search" placeholder="Search features…" value="${esc(FEAT_Q)}" aria-label="Search features"></div></div>
    <div id="feat-bar">${featBarHTML()}</div><div class="feat-grid" id="feat-grid">${featCardsHTML(featCardList())}</div>${reminderMessage?`<p class="mut" role="status" style="margin:10px 0 0;font-size:12.5px">${esc(reminderMessage)}</p>`:''}</section>`;
}
document.addEventListener('change',e=>{if(e.target.id==='tcg-luck')tcgLuck.set(e.target.value);if(e.target.id==='swf-prompt-mode'){ls.set(SWF_PROMPT_KEY,e.target.value);ls.del(SWF_WARN_UNTIL_KEY)}});
app.addEventListener('input',e=>{
  if(e.target.id!=='feat-search')return;
  FEAT_Q=e.target.value;
  const grid=document.getElementById('feat-grid');
  if(grid)grid.innerHTML=featCardsHTML(featCardList());
});
function timelineRemindersSettings(){
  if(!remindersAvailable()||!SY.user||SY.user.isAnonymous)return '';
  const on=ls.get(REMINDERS,false)===true&&Notification.permission==='granted';
  return `<div class="gap"></div><section class="zone"><div class="set-row">
    <div><h3>Timetable reminders</h3><p class="mut">Get timetable notifications at the times selected in Alert Settings.</p></div>
    <button class="chip ${on?'on':''}" aria-pressed="${on}" data-a="timeline-reminders" aria-label="Timetable reminders">${on?'On':'Off'}</button>
    </div><div class="set-row"><div><h3>Class alerts</h3><p class="mut">Every school day: first class in 1 hour (wake up), recess in 5 min, next class in 10 min.</p></div>
    <button class="chip ${clsNotifOn()?'on':''}" aria-pressed="${clsNotifOn()}" data-a="cls-notif" aria-label="Class alerts">${clsNotifOn()?'On':'Off'}</button></div><p class="mut" role="status">${esc(reminderMessage)}</p></section>`;
}
function offerTimelineReminders(){
  const user=SY.user;
  if(!remindersAvailable()||!user||user.isAnonymous||ls.get(REMINDERS,false)||Notification.permission==='denied')return;
  const key=REMINDER_OFFER+':'+user.uid;
  if(ls.get(key,false))return;
  ls.set(key,true);
  showModal('Turn on timetable reminders?','LockInLah can notify you about upcoming timetable dates. You can change this anytime in Settings → Features.','Turn on',()=>setTimelineReminders(true),false,undefined,'Later');
}
async function setTimelineReminders(enabled){
  if(!remindersAvailable()||!SY.user||SY.user.isAnonymous)return;
  const user=SY.user;
  if(!enabled){
    ls.set(REMINDERS,false);
    reminderMessage='Timetable reminders are off.';
  }else{
    let permission;
    try{permission=await Notification.requestPermission()}catch{permission='denied'}
    if(user!==SY.user)return;
    ls.set(REMINDERS,permission==='granted');
    reminderMessage=permission==='granted'?'Timetable reminders are on.':'Allow notifications for LockInLah in your browser or device settings.';
    if(permission==='granted')checkTimelineReminders();
  }
  ntQueuePushSync();
  if(VIEW==='settings')settings();
  else if(VIEW==='overview'){OV.msg=reminderMessage;overviewPage()}
}
let quizUiDay=ovIso(new Date());
function checkQuizDay(){
  const day=ovIso(new Date());
  if(day===quizUiDay||!ENTERED||document.hidden||MODAL||document.querySelector('.ov-mbd'))return;
  quizUiDay=day;
  if(VIEW==='home')home();
  else if(VIEW==='overview')overviewPage();
  else if(VIEW==='proj'&&!NPFORM&&!EDP&&!NPT&&!MAN)projects();
}
document.addEventListener('visibilitychange',checkQuizDay);
window.addEventListener('focus',checkQuizDay);
setInterval(checkQuizDay,60000);
function enterApp(){
  if(ENTERED)return;
  if(PROJ)document.title=PNAME+' · LockInLah';
  ENTERED=true;expireChatHistory();
  const watchCode=/^#watch-live=([A-HJ-NP-Z0-9]{6})$/.exec(location.hash)?.[1];
  if(watchCode){
    history.replaceState(history.state,'',location.pathname+location.search);
    landing();
    if(bonusQuizOwner())watchLiveJoin(watchCode);
    else if(SY.user&&!SY.user.isAnonymous){
      const user=SY.user,{fs,db}=SY;
      Promise.all([fs.getDocFromServer(fs.doc(db,'restrictedAnimeControl','manager')),
        fs.getDocFromServer(fs.doc(db,'admins',user.uid))]).then(([manager,admin])=>{
        if(SY.user===user&&manager.data()?.uid===user.uid&&admin.exists()){
          ANIME_MANAGER=true;ISADMIN=true;updateNavigation();watchLiveJoin(watchCode);
        }
      }).catch(()=>{});
    }
    return;
  }
  if(VIEW==='live'&&liveGame?.joinOnly)return;
  const flash=sessionStorage.getItem('amlq-flash');
  if(flash){sessionStorage.removeItem('amlq-flash');IMPMSG=flash;projects();if(flash.startsWith('Backup restored:'))fileResult('Backup restore',flash);return}
  if(PENDING_TRACKER){PENDING_TRACKER=false;try{history.replaceState(history.state,'',location.pathname+location.search)}catch(e){}trackerPage();return}
  if(location.hash==='#daily-quiz'&&!PENDING_JOIN&&!PENDING_CHESS&&!PENDING_TCG&&typeof dailyQuizPage==='function'){
    try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
    VIEW='daily-quiz';dailyQuizPage();window.scrollTo(0,0);return;
  }
  if(location.hash==='#ov-tl'&&!PENDING_JOIN&&!PENDING_CHESS&&!PENDING_TCG){
    landing();requestAnimationFrame(()=>document.getElementById('ov-tl')?.scrollIntoView());return;
  }
  if(PENDING_VIEW)tkViewOpen();else if(PENDING_JOIN||PENDING_CHESS||PENDING_TCG||PENDING_FRIEND||spotOpen||!restoreTabView())landing();
}
setInterval(()=>{if(ENTERED)expireChatHistory()},3600000);
