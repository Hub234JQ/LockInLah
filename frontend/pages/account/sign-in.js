const memberRef=uid=>SY.fs.doc(SY.db,'members',uid);
function clearAppRegistrationWatch(){
  AUTH_SCREEN.unsub?.();
  AUTH_SCREEN.unsub=null;
}
function handleGoogleSession(user){
  if(SY.user?.uid!==user?.uid){
    storyEndAccess();storyClearRestricted();
    window.mediaAnalytics?.stop();
    window.animeSiteAnalytics?.stop();
    if(VIEW==='analytics'){
      document.querySelector('[data-ana-tab="ggg"]')?.remove();
      document.querySelector('.ggg-analytics')?.remove();
    }
  }
  if(awHostSync&&awHostSync.owner!==user?.uid)awStopHostedSync();
  if(awFavoriteSync&&awFavoriteSync.owner!==user?.uid)awStopFavoriteSync();
  if(awHistorySync&&awHistorySync.owner!==user?.uid)awStopWatchHistorySync();
  if(watchSavedSync&&watchSavedSync.owner!==user?.uid)stopWatchSavedSync();
  if(awParkedEpisode&&awParkedEpisode.owner!==user?.uid)awClearParkedEpisode();
  if(mgOtherCloud&&mgOtherCloud.owner!==user?.uid)mgStopOtherSync();
  if(VIEW==='mic-remote'){SY.user=user;return}
  offlineAppSession=false;
  let last=lsr(SUID,'')||lsr(SYNC_SINCE,null)?.uid||''; // older versions forgot the account on sign-out but left its data here
  if(!last&&user?.email&&!user.isAnonymous){const mail=ls.get('amlq-last-email','');if(mail&&mail!==user.email)last=mail}
  clearAppRegistrationWatch();
  AUTH_SCREEN.user=user&&!user.isAnonymous?user:null;
  AUTH_SCREEN.checking=AUTH_SCREEN.retry=AUTH_SCREEN.saving=false;
  registrationName='';
  if(user?.isAnonymous){
    SY.user=user;ISADMIN=false;MEDIA_VIEWER=false;watchAnimeAccess(user);
    if(VIEW==='gate'&&!(canRestoreTab()&&tabView.view==='live'&&tabView.live?.player&&restoreTabLive(tabView.live)))gate();
    return;
  }
  if(user&&GUEST){GUEST=false;if(liveGame?.room||!liveGame?.joinOnly){if(liveGame&&!liveGame.room)PENDING_JOIN=liveGame.code||null;closeLiveGame()}}
  if(user&&last&&last!==user.uid){ytmDisconnect();wipeLocal();rawSet(SUID,JSON.stringify(user.uid));location.reload();return}
  clearTimeout(SY.timer);
  syncStop();
  SY.user=null;ISADMIN=false;MEDIA_VIEWER=false;watchAnimeAccess(null);if(!user)lapStart();
  if(!user)window.initUserPermGuard?.(null);
  if(user){
    rawSet(SUID,JSON.stringify(user.uid));tabOwner=user.uid;
    checkAppRegistration(user);
    return;
  }
  ytmDisconnect();
  AUTH_SCREEN.mode='login';
  if(GATE){ENTERED=false;closeModal();CHATOPEN=false;chatUI();if(VIEW!=='tkview'&&VIEW!=='mic-remote'&&(!signedOutVisitor()||!guestMayOpen(VIEW))){if(signedOutVisitor()&&sessionStorage.getItem('rq-guest')==='1'&&['boot','gate',''].includes(VIEW||''))gamesPage();else gate()}}
  else{syncStatus('');if(VIEW==='settings')settings()}
}
function requireAppRegistration(){
  offlineAppSession=false;ls.del(APP_REG_CACHE);
  clearAppRegistrationWatch();
  clearTimeout(SY.timer);syncStop();
  if(liveGame&&!liveGame.joinOnly)closeLiveGame();
  chOnlineStop();
  SY.user=null;ISADMIN=false;MEDIA_VIEWER=false;registrationName='';
  watchAnimeAccess(null);
  AUTH_SCREEN.mode='register';AUTH_SCREEN.checking=AUTH_SCREEN.retry=false;
  ENTERED=false;closeModal();CHATOPEN=false;chatUI();
  syncStatus('');
  gate();
}
function activateAppRegistration(user,data){
  if(AUTH_SCREEN.user!==user||(SY.user===user&&!offlineAppSession))return;
  offlineAppSession=false;
  AUTH_SCREEN.retry=false;
  registrationName=data?.name||'';
  ls.set(APP_REG_CACHE,{uid:user.uid,name:registrationName});
  if(user.email)ls.set('amlq-last-email',user.email);
  SY.user=user;
  try{usagePage()}catch{}
  syncStatus('');
  watchAnimeAccess(user);
  window.initUserPermGuard?.(user);
  try{updateNavigation()}catch{}
  AUTH_SCREEN.unsub=SY.fs.onSnapshot(memberRef(user.uid),{includeMetadataChanges:true},snapshot=>{
    if(AUTH_SCREEN.user!==user||SY.user!==user||snapshot.metadata?.fromCache||snapshot.metadata?.hasPendingWrites)return;
    if(!snapshot.exists()){
      /* Double-check before ever logging out — never kick an existing user with saved data to registration */
      SY.fs.getDocs(SY.fs.query(SY.fs.collection(SY.db,'users',user.uid,'kv'),SY.fs.limit(1))).then(kvSnap=>{
        if(AUTH_SCREEN.user!==user||SY.user!==user)return;
        if(!kvSnap.empty){
          const fallbackName=registrationName||firstName(user.displayName).slice(0,40)||'Player';
          SY.fs.setDoc(memberRef(user.uid),{name:fallbackName,email:maskEmail(user.email),lastSeen:SY.fs.serverTimestamp()},{merge:true}).catch(()=>{});
        }
      }).catch(()=>{});
    }
  },()=>{});
  ls.set(SON,true);
  syncStart();
  const adminReady=adminCheck();
  if(canRestoreTab()&&tabView.view==='admin')adminReady.then(()=>{if(VIEW==='admin'&&ISADMIN)adminLoad()});
  memberPing();
  setTimeout(()=>{if(SY.user===user)boardsPush()},8000);
  lapStart(); // this laptop answers your phone, when that switch is on
  if(GATE||VIEW==='gate')enterApp();
  if(pendingSmartWatchRestore){
    pendingSmartWatchRestore=false;
    const startupView=VIEW;
    void adminReady.then(()=>{
      if(SY.user===user&&VIEW===startupView&&canRestoreTab()&&bonusQuizOwner())restoreTabView();
    });
  }
  autoJoinLiveInvite();
  if(VIEW==='analytics')window.analyticsPage?.();
  if(VIEW==='settings')settings();
  checkTimelineReminders();
}
async function checkAppRegistration(user){
  if(AUTH_SCREEN.user!==user||AUTH_SCREEN.checking)return;
  const cached=ls.get(APP_REG_CACHE,null);
  if(cached?.uid===user.uid){
    /* Optimistic instant restore on reload so signed-in users never see the sign-in/sign-up screen */
    if(!navigator.onLine){
      offlineAppSession=true;SY.user=user;registrationName=cached.name||'';
      syncStatus('Offline · progress is saved on this device.');
      enterApp();checkTimelineReminders();return;
    }
    activateAppRegistration(user,cached);
    SY.fs.getDocFromServer(memberRef(user.uid)).then(async snapshot=>{
      if(AUTH_SCREEN.user!==user)return;
      if(snapshot.exists()){
        if(snapshot.data()?.name)ls.set(APP_REG_CACHE,{uid:user.uid,name:snapshot.data().name});
        return;
      }
      /* Only require registration if this account truly has no saved data either */
      try{
        const kvSnap=await SY.fs.getDocs(SY.fs.query(SY.fs.collection(SY.db,'users',user.uid,'kv'),SY.fs.limit(1)));
        if(AUTH_SCREEN.user!==user)return;
        if(!kvSnap.empty){
          const fallbackName=cached.name||firstName(user.displayName).slice(0,40)||'Player';
          await SY.fs.setDoc(memberRef(user.uid),{name:fallbackName,email:maskEmail(user.email),lastSeen:SY.fs.serverTimestamp()},{merge:true}).catch(()=>{});
          return;
        }
      }catch{return}
      requireAppRegistration();
    }).catch(()=>{});
    return;
  }
  AUTH_SCREEN.checking=true;AUTH_SCREEN.retry=false;
  syncStatus('Checking your registration…');
  if(VIEW==='gate')gate();
  try{
    const snapshot=await SY.fs.getDocFromServer(memberRef(user.uid));
    if(AUTH_SCREEN.user!==user)return;
    if(snapshot.exists()){
      AUTH_SCREEN.checking=false;
      activateAppRegistration(user,snapshot.data());
      return;
    }
    /* If this Google account already has saved cloud data (existing user/admin whose members/{uid} doc is missing), restore it silently instead of treating them as new */
    try{
      const kvSnap=await SY.fs.getDocs(SY.fs.query(SY.fs.collection(SY.db,'users',user.uid,'kv'),SY.fs.limit(1)));
      if(AUTH_SCREEN.user!==user)return;
      if(!kvSnap.empty){
        const fallbackName=firstName(user.displayName).slice(0,40)||'Player';
        const data={name:fallbackName,email:maskEmail(user.email)};
        await SY.fs.setDoc(memberRef(user.uid),{...data,lastSeen:SY.fs.serverTimestamp()},{merge:true});
        AUTH_SCREEN.checking=false;
        activateAppRegistration(user,data);
        return;
      }
    }catch{}
    AUTH_SCREEN.checking=false;
    requireAppRegistration();
  }catch{
    if(AUTH_SCREEN.user!==user)return;
    AUTH_SCREEN.checking=false;
    if(!navigator.onLine&&cached?.uid===user.uid){checkAppRegistration(user);return}
    AUTH_SCREEN.retry=true;
    syncStatus('Could not check your registration. Check your connection and try again.');
    if(VIEW==='gate'||VIEW==='boot')gate();
  }
}
async function registerAppAccount(form){
  const {user}=AUTH_SCREEN;
  if(!user||SY.user||AUTH_SCREEN.checking||AUTH_SCREEN.saving)return;
  const name=String(new FormData(form).get('username')||'').trim().slice(0,40)||firstName(user.displayName).slice(0,40)||'Player';
  const {fs,db}=SY,ref=memberRef(user.uid);
  AUTH_SCREEN.saving=true;
  form.querySelector('button[type="submit"]').disabled=true;
  syncStatus('Saving your registration…');
  try{
    const member=await fs.runTransaction(db,async tx=>{
      const snapshot=await tx.get(ref);
      if(snapshot.exists())return snapshot.data();
      const data={name,email:maskEmail(user.email)};
      tx.set(ref,{...data,lastSeen:fs.serverTimestamp()});
      return data;
    });
    if(AUTH_SCREEN.user===user){activateAppRegistration(user,member);setTimeout(()=>{if(window.resumeGuide?.())return;if(!ls.get('amlq-onboard-done',false)){if(window.startGuide)startGuide(member?.name||'');else openFolderOnboarding(member?.name||'')}},600)}
  }catch(error){
    if(AUTH_SCREEN.user===user)syncStatus('Could not register ('+(error.code||'error')+'). Try again.');
  }finally{
    if(AUTH_SCREEN.user===user){AUTH_SCREEN.saving=false;form.querySelector('button[type="submit"]').disabled=false}
  }
}
async function syncSignIn(opts={}){
  const useRedirect=typeof opts==='boolean'?opts:!!opts?.useRedirect;
  const selectAccount=typeof opts==='object'&&!!opts?.selectAccount;
  if(!SY.ready){await syncLoad();if(!SY.ready){syncStatus('Could not reach Google sign-in. Check your internet and try again.');return}}
  const au=SY.au,pr=new au.GoogleAuthProvider();
  if(selectAccount){
    pr.setCustomParameters({prompt:'select_account'});
  }else{
    const lastEmail=ls.get('amlq-last-email','');
    if(lastEmail)pr.setCustomParameters({login_hint:lastEmail});
  }
  syncStatus(useRedirect?'Redirecting to Google sign-in…':'Opening Google sign-in…');
  if(SY.user&&!SY.user.isAnonymous){syncPush().catch(()=>{})}
  if(useRedirect){
    try{await au.signInWithRedirect(SY.auth,pr)}catch(e){syncStatus('Sign-in failed ('+(e.code||'error')+').')}
    return;
  }
  let slowTimer=setTimeout(()=>{
    if(!SY.user&&/Opening Google/.test(SY.status||'')){
      const s=document.getElementById('syncst');
      if(s)s.innerHTML='Popup blocked? Allow popups for this site and click Continue with Google again.';
    }
  },5000);
  try{
    const {user}=await au.signInWithPopup(SY.auth,pr);
    clearTimeout(slowTimer);
    if(AUTH_SCREEN.user===user&&!SY.user)checkAppRegistration(user);
  }catch(e){
    clearTimeout(slowTimer);
    if(e.code==='auth/popup-blocked'){
      syncStatus('Popup was blocked by your browser. Please allow popups for this site and click Continue with Google again.');
      return;
    }
    if(/operation-not-supported/.test(e.code||''))return au.signInWithRedirect(SY.auth,pr);
    syncStatus(e.code==='auth/popup-closed-by-user'?'Sign-in cancelled.':e.code==='auth/cancelled-popup-request'?'Sign-in popup was closed. Please try again.':e.code==='auth/unauthorized-domain'?'This site address is not allowed in Firebase yet (add it under Authentication → Settings → Authorized domains).':'Sign-in failed ('+(e.code||'error')+').');
  }
}
/* delete the Google sign-in account: saved data in the cloud, leaderboard score, the login, then this device's copy */
function delOk(){const i=document.getElementById('del-confirm'),v=(i?.value||'').trim().toLowerCase();return !!SY.user&&!!v&&v===(SY.user.email||'delete').toLowerCase()}
document.addEventListener('input',e=>{if(e.target.id==='del-confirm'){const b=document.getElementById('del-btn');if(b)b.disabled=!delOk()}});
async function syncDeleteAccount(){
  const {au,fs,db}=SY,user=SY.user;if(!SY.ready||!user)return;
  syncStatus('Confirm with Google to delete your account…');
  try{await au.reauthenticateWithPopup(user,new au.GoogleAuthProvider())}
  catch(e){syncStatus('Account not deleted: Google sign-in was cancelled.');return}
  syncStatus('Deleting your account…');
  clearTimeout(SY.timer);syncStop();mgStopOtherSync();awStopHostedSync();awStopFavoriteSync();awStopWatchHistorySync();stopWatchSavedSync();awClearParkedEpisode();watchLiveClose();
  watchSceneJob?.controller?.abort();watchSceneJob=null;
  try{
    const docs=(await Promise.all(['kv','watchRooms','privateManga','privateSettings','aiCalls','aiReplies'].map(name=>fs.getDocs(fs.collection(db,'users',user.uid,name))))).flatMap(result=>result.docs);
    const friendCode=String(ls.get('amlq-friend-code','')||'').trim()||(()=>{try{const d=docs.find(x=>x.id==='amlq-friend-code');return d?String(JSON.parse(d.data()?.v||'""')||'').trim():''}catch{return ''}})();
    for(let i=0;i<docs.length;i+=400){const b=fs.writeBatch(db);docs.slice(i,i+400).forEach(d=>b.delete(d.ref));await b.commit()}
    await fs.deleteDoc(fs.doc(db,'sprintLeaderboard',user.uid)).catch(()=>{});
    await fs.deleteDoc(fs.doc(db,'animeLeaderboard',user.uid)).catch(()=>{});
    await fs.deleteDoc(fs.doc(db,'coinsLeaderboard',user.uid)).catch(()=>{});
    await fs.deleteDoc(fs.doc(db,'songLeaderboard',user.uid)).catch(()=>{});
    await fs.deleteDoc(fs.doc(db,'charLeaderboard',user.uid)).catch(()=>{});
    if(friendCode)await fs.deleteDoc(fs.doc(db,'friendCodes',friendCode)).catch(()=>{});
    await Promise.all(['calls','replies'].map(sub=>fs.getDocs(fs.collection(db,'aiShares',user.uid,sub)).then(s=>Promise.all(s.docs.map(d=>fs.deleteDoc(d.ref).catch(()=>{})))).catch(()=>{})));
    await fs.deleteDoc(fs.doc(db,'aiShares',user.uid)).catch(()=>{});
    await fs.getDocs(fs.query(fs.collection(db,'sharedTrackers'),fs.where('owner','==',user.uid))).then(s=>Promise.all(s.docs.map(d=>fs.deleteDoc(d.ref).catch(()=>{})))).catch(()=>{});
    await usageDelete(user.uid).catch(()=>{});
    await fs.deleteDoc(fs.doc(db,'members',user.uid)).catch(()=>{});
    await au.deleteUser(user);
  }catch(e){syncStatus('Could not finish deleting your account. Check your connection and try again. ('+(e?.code||e?.message||'error')+')');syncStart();return}
  try{await storyEraseArt(user.uid)}catch{}
  try{await window.reviMemory?.erase(user.uid)}catch{}
  try{localStorage.removeItem(storyKey(user.uid));wipeLocal()}catch{}
  try{ls.del(SON);ls.del('amlq-last-email');rawSet(SUID,'""')}catch{}
  tellUser('Account deleted','Your account and saved data were deleted.',()=>location.reload());setTimeout(()=>location.reload(),8000);
}
/* Send what is left, then clear this device, so the next person here starts empty. Asks first when something would be lost. */
async function syncSignOut(anyway){
  if(!SY.ready||syncSignOut.busy)return;
  syncSignOut.busy=true;
  try{
    if(anyway!==true){
      syncStatus('Saving to your account…');
      const left=await syncSendAll(),big=syncTooBig();
      if(left.length||big.length){
        syncStatus('Still signed in. Not everything is in your account yet.');
        showModal('Sign out and lose some work?',(left.length?'Some changes are not in your account yet. Check your internet and try again in a minute. ':'')+
          (big.length?'The files in <b>'+big.map(p=>esc(p.name)).join('</b>, <b>')+'</b> are too big to sync and are only on this device. ':'')+
          'If you sign out now, they are removed from this device for good. To keep them, first download a backup in Settings → Account.','Sign out anyway',()=>syncSignOut(true),true);
        return;
      }
    }
    chForgetRoom();chOnlineStop();
    await SY.au.signOut(SY.auth);
    wipeLocal();location.reload();
  }catch(e){syncStatus('Could not sign out ('+(e?.code||'error')+'). Try again.')}
  finally{syncSignOut.busy=false}
}
