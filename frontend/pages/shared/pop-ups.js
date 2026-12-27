/* Age, rules and the optional usage counts. Nothing is counted until the person says yes. */
const AGREE={ok:()=>ls.get('amlq-agree',0)>=1,usage:()=>ls.get('amlq-usage-ok',null)===true};
const agreeBoxes=()=>`<div class="agree-list"><label class="agree-row"><input type="checkbox" data-agree="rules"${AGREE.ok()?' checked':''}><span><b>I’m 13 or older</b><small>I agree to the <button type="button" class="agree-link" data-a="rules-open">rules</button> and <button type="button" class="agree-link" data-a="privacy-policy">privacy policy</button></small></span></label>
  <label class="agree-row"><input type="checkbox" role="switch" class="agree-sw" data-agree="usage"${AGREE.usage()?' checked':''}><span><b>Help improve LockInLah</b><small>Count the pages and buttons I use. Optional</small></span></label></div>`;
function agreeSave(root){
  if(!root.querySelector('[data-agree=rules]')?.checked)return false;
  ls.set('amlq-agree',1);ls.set('amlq-usage-ok',!!root.querySelector('[data-agree=usage]')?.checked);return true;
}
function agreeCard(){
  if(AGREE.ok()||!signedUser()||window.claude?.use||document.querySelector('.agree-card')||['quiz','gate','live','mic-remote','guess'].includes(VIEW))return;
  const card=document.createElement('section');card.className='agree-card';card.setAttribute('aria-label','Rules and privacy');
  card.innerHTML=`<header><span class="agree-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.700-7-5.400-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg></span><div><h3>One quick check</h3><p>You only do this once on this device.</p></div></header>${agreeBoxes()}<button type="button" class="btn agree-go" data-ag="ok" disabled>Continue</button><button type="button" class="agree-link agree-young" data-ag="young">I’m under 13</button>`;
  const go=card.querySelector('.agree-go'),rules=card.querySelector('[data-agree=rules]');
  rules.addEventListener('change',()=>{go.disabled=!rules.checked});go.disabled=!rules.checked;
  card.addEventListener('click',event=>{
    const choice=event.target.closest('[data-ag]')?.dataset.ag;
    if(choice==='ok'){if(agreeSave(card))card.remove()}
    if(choice==='young'){card.remove();underAge()}
  });
  document.body.append(card);
}
function underAge(){
  showModal('Accounts are for 13 and older','You can still play the guest games with no account, and nothing is saved online. To remove an account you already made, open Settings → Account → Delete my account.',SY.user&&!SY.user.isAnonymous?'Sign out':'OK',()=>{if(SY.user&&!SY.user.isAnonymous)SY.au.signOut(SY.auth)});
}
function openPrivacyPolicy(topic){
  closeModal();
  const dialog=document.createElement('dialog');
  MODAL=dialog;
  dialog.className='privacy-dialog';
  dialog.setAttribute('aria-labelledby','privacy-dialog-title');
  dialog.innerHTML=`<header class="privacy-dialog-head"><h2 id="privacy-dialog-title" tabindex="-1" autofocus>${topic==='#privacy-rules'?'Rules':'Privacy Policy'}</h2><button type="button" class="chip">Close</button></header>
    <div class="privacy-dialog-body" tabindex="0" aria-label="Policy text"></div>`;
  const body=dialog.querySelector('.privacy-dialog-body');
  body.append(document.getElementById('privacy-policy-content').content.cloneNode(true));
  dialog.querySelector('button').addEventListener('click',closeModal);
  dialog.addEventListener('close',()=>{
    if(MODAL===dialog)MODAL=null;
    dialog.remove();
  });
  body.addEventListener('click',event=>{
    const link=event.target.closest('.privacy-topics a');
    if(!link)return;
    const heading=body.querySelector(link.hash);
    if(!heading)return;
    event.preventDefault();
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start'});
  });
  document.body.append(dialog);
  dialog.showModal();
  if(topic)body.querySelector(topic)?.scrollIntoView({block:'start'});
}
function showModal(title,body,okText,onOk,bad,alternate,cancelText='Cancel'){
  closeModal();MODAL=document.createElement('div');MODAL.className='modal';MODAL.setAttribute('role','dialog');MODAL.setAttribute('aria-modal','true');
  MODAL.innerHTML=`<div class="card"><h3 style="margin-bottom:8px">${esc(title)}</h3><p style="margin:0 0 16px">${body}</p><div class="row" style="justify-content:flex-end">${cancelText?`<button class="btn alt" data-m="no">${esc(cancelText)}</button>`:''}${alternate?`<button class="btn ${bad?'bad':''}" data-m="alternate">${esc(alternate.label)}</button>`:''}<button class="btn ${bad?'bad':''}" data-m="ok">${esc(okText)}</button></div></div>`;
  MODAL.addEventListener('click',e=>{const action=e.target.closest('[data-m]')?.dataset.m;if(e.target===MODAL||action==='no')return closeModal();if(action==='ok'||action==='alternate'){closeModal();if(action==='ok')onOk();else alternate.run()}});
  /* above an open window of the browser's own kind; when that window closes first, the question stays */
  const m=MODAL,over=[...document.querySelectorAll('dialog:modal')].pop();(over||document.body).appendChild(m);
  over?.addEventListener('close',()=>{if(MODAL===m)document.body.append(m)},{once:true});
  MODAL.querySelector(bad?'[data-m=no]':'[data-m=ok]').focus();
}
/* one line of text in our own box, never the browser's grey one. An empty answer goes to onOk only when `blank` is given */
function askText(title,label,value,okText,onOk,blank=null,max=40){
  let val=String(value||'');
  showModal(title,`<label class="ask-text">${esc(label)}<input type="text" id="ask-in" maxlength="${max}" autocomplete="off" value="${esc(val)}"></label>`,okText,()=>{const v=val.trim();if(v)onOk(v);else if(blank!==null)onOk(blank)});
  const m=MODAL,i=m.querySelector('#ask-in');i.oninput=()=>{val=i.value};i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();m.querySelector('[data-m=ok]').click()}};
  i.focus();i.select();
}
function tellUser(title,text,then){showModal(title,esc(text),'OK',()=>then?.(),false,null,'')}
let STARTMSG='';
function quizSetSummary(){
  const m=CFG.mix&&mixTotal(CFG.mix)?Object.entries(CFG.mix).filter(([,n])=>n).map(([t,n])=>n+' '+(MIX_TYPES[t]||t).toLowerCase()).join(', '):(CFG.n==='all'?'All':CFG.n||20)+' questions';
  const t=quizSeconds();
  return [m,CFG.order==='lab'?'in lab order':'shuffled',t?(t<60?t+' s':t/60+' min')+' timer':'no timer'].filter(Boolean).join(' · ');
}
/* the newest unfinished set: the open lab quiz first, then any saved one */
function resumeAny(){
  if(S&&!S.mode&&!S.done&&Array.isArray(S.ids)&&S.ids.some(id=>!S.res[id]))return {cur:true};
  return continueItems()[0]||null;
}
