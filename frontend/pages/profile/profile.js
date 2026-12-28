/* noPhoto: the student removed their photo, so show initials even when Google has a photo */
function saveProfileDetails(name,photo,noPhoto){noPhoto=!photo&&!!noPhoto;if(name||photo||noPhoto)ls.set(USER_PROFILE,{name,photo,...(noPhoto?{noPhoto:true}:{})});else ls.del(USER_PROFILE);boardsPush();if(NEW_DESIGN)ndFace()}
let registrationName='';
function profileDetails(){
  const saved=ls.get(USER_PROFILE,null);
  return {name:(typeof saved?.name==='string'?saved.name.slice(0,40):'')||registrationName,photo:profilePhotoData(saved?.photo)?saved.photo:'',noPhoto:saved?.noPhoto===true};
}
function profilePhotoData(value){
  return typeof value==='string'&&value.length<=140000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value);
}
function googlePhoto(){
  const url=SY.user?.photoURL;
  return typeof url==='string'&&url.startsWith('https://')?url:'';
}
function accountPhoto(){
  if(ls.get(USER_PROFILE,null)?.noPhoto===true)return '';
  const url=SY.user?.photoURL;
  return typeof url==='string'&&url.startsWith('https://')?url:'';
}
async function chooseProfilePhoto(file){
  if(!file||PF.busy)return;
  PF.menu=false;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){
    PF.msg='Choose a JPG, PNG or WebP up to 8 MB.';profile();return;
  }
  PF.busy=true;PF.msg='Preparing photo…';profile();
  let image;
  try{
    image=await createImageBitmap(file);
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=192;
    const ctx=canvas.getContext('2d');
    const side=Math.min(image.width,image.height);
    ctx.fillStyle='#fff';ctx.fillRect(0,0,192,192);
    ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,192,192);
    const photo=canvas.toDataURL('image/jpeg',0.85);
    if(!profilePhotoData(photo))throw new Error('Invalid photo');
    saveProfileDetails(profileDetails().name,photo);PF.msg='Photo updated.';
  }catch{PF.msg='Could not open that photo. Try another image.'}
  finally{
    image?.close();PF.busy=false;
    if(VIEW==='profile')profile();
  }
}

function profile(){
  VIEW='profile';RV=null;
  const own=profileDetails(),editing=!!profileDraft;
  const defaultName=firstName(SY.user?.displayName)||maskEmail(SY.user?.email)||(CDB.on?'claude.ai account':'This browser');
  const identity=own.name.trim()||defaultName;
  const avatar=own.photo||accountPhoto();
  const initials=identity.trim().split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]||'').join('').toUpperCase();
  const modules=[...(AMLON?[[AML_NAME(),'amlq-lab-v1']]:[]),...PROJS.map(p=>[p.name,'amlq-p-'+p.id])];
  let attempted=0,correct=0;
  const rows=modules.map(([name,key])=>{
    const records=projectQuizKeys(key).flatMap(scope=>Object.values((scope===bankKey()?P:ls.get(scope+':p',{}))||{})).filter(r=>r?.r==='c'||r?.r==='w');
    const right=records.filter(r=>r.r==='c').length;
    attempted+=records.length;correct+=right;
    return records.length?`<li><b>${esc(name)}</b><span class="mut">${right} of ${records.length} correct</span></li>`:'';
  }).join('');
  const anime=ls.get(ANIME_ACCURACY,{tried:0,correct:0});
  const acc=attempted?Math.round(correct/attempted*100)+'%':'–';
  app.innerHTML=`${NEW_DESIGN?'<div class="dashboard-head"><h2>Profile</h2></div>':''}<section class="zone"><div class="pf-head">
    <div class="pf-pic-wrap"><button class="profile-avatar pf-pic" data-a="pf-photo" aria-haspopup="menu" aria-expanded="${PF.menu}" aria-label="Profile photo options" title="Profile photo" ${PF.busy?'disabled':''}>${esc(initials)}${avatar?`<img id="profile-avatar-image" src="${esc(avatar)}" alt="" referrerpolicy="no-referrer">`:''}</button><span class="pf-cam" aria-hidden="true">${ic('camera')}</span>
      ${PF.menu?`<div class="pf-menu" role="menu">${avatar?'<button role="menuitem" data-a="pf-view">🔍 View photo</button>':''}<label role="menuitem" for="profile-photo" tabindex="0">📷 ${avatar?'Change photo':'Add photo'}</label>${own.noPhoto&&googlePhoto()?'<button role="menuitem" data-a="pf-google">↩️ Use Google photo</button>':''}${avatar?`<button role="menuitem" class="del" data-a="pf-remove">🗑️ Remove photo</button>`:''}</div>`:''}
      <input id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp" hidden></div>
    <div class="pf-id"><p class="mut pf-kicker">${NEW_DESIGN?'':'Profile '}<span class="role-tag role-${accountRole()}">${ROLE_LABEL[accountRole()]}</span></p>${editing?`<div class="pf-name-edit"><input id="profile-name" type="text" maxlength="40" aria-label="Display name" value="${esc(profileDraft.name)}" placeholder="${esc(defaultName)}"><button class="chip" data-a="profile-save" title="Save name" aria-label="Save name">✓</button><button class="chip" data-a="profile-cancel" title="Cancel" aria-label="Cancel">✕</button></div>`
      :`<div class="pf-name"><h2>${esc(identity)}</h2><button class="pf-pen" data-nohover data-a="profile-edit" title="Edit name" aria-label="Edit name">✏️</button></div>`}
      ${!editing||NEW_DESIGN?`<div class="pf-acct"><button class="pf-acct-btn pf-gear" data-a="settings" title="Settings" aria-label="Settings">${ic('gear')}</button><button class="pf-acct-btn pf-gear" data-a="help-open" title="Help" aria-label="Help">${ic('help')}</button>${ISADMIN?`<button class="pf-acct-btn pf-gear" data-a="admin" title="Admin" aria-label="Admin">${ic('shield')}</button>`:''}${appCanInstall()&&!appInstalled()?`<button type="button" class="pf-acct-btn pf-gear" data-a="install-app" title="Install app" aria-label="Install LockInLah as an app"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:0"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></button>`:''}${SY.user&&!SY.user.isAnonymous?`<button class="pf-acct-btn" data-a="syncin-switch" title="Sign in with a different Google account">Switch account</button><button class="pf-acct-btn" data-a="syncout">↪ Sign out</button>`:''}</div>`:''}
      ${PF.msg?`<p class="mut" role="status" style="margin:4px 0 0;font-size:13px">${esc(PF.msg)}</p>`:''}</div>
    <button class="chip pf-coins" data-a="leaderboard" data-v="coins" title="Coins from all games · open the coins leaderboard">${coinTag()}</button></div>
    <div class="pf-stats">
      <div class="pf-stat"><b>${modules.length}</b><span>Projects</span></div>
      <div class="pf-stat"><b>${acc}</b><span>Accuracy${attempted?` · ${correct} of ${attempted}`:''}</span></div>
      <div class="pf-stat pf-stat-anime"><b>${anime?.tried?Math.round(anime.correct/anime.tried*100)+'%':'–'}</b><span>Anime accuracy${anime?.tried?` · ${anime.correct} of ${anime.tried}`:''}</span></div>
    </div>
    <div class="pf-links">
      <button class="pf-link" data-a="friends" title="Your friends and invite link">👥<span>Friends</span></button>
      <button class="pf-link" data-a="leaderboard">🏆<span>Leaderboard</span></button>
    </div>
  </section>
    ${rows?`<details class="zone pf-progress"><summary>Project accuracy</summary><ul>${rows}</ul></details>`:''}
    ${PF.view&&avatar?`<div class="pf-view" data-a="pf-view-close" role="dialog" aria-label="Profile photo, click to close"><img src="${esc(avatar)}" alt="" referrerpolicy="no-referrer"></div>`:''}
`;
  const nameBox=document.getElementById('profile-name');
  nameBox?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();app.querySelector('[data-a=profile-save]')?.click()}else if(e.key==='Escape')app.querySelector('[data-a=profile-cancel]')?.click()});
  const image=document.getElementById('profile-avatar-image');
  if(image){
    image.addEventListener('error',()=>{image.hidden=true},{once:true});
    if(image.complete&&!image.naturalWidth)image.hidden=true;
  }
}

const quizTimetableTests=pid=>pid?ovLoadProj(pid).filter(e=>e.kind==='test'||e.kind==='lab'):[];
