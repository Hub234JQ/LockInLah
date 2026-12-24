const appInstall={prompt:null,worker:null};
const appInstalled=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const appCanInstall=()=>isSecureContext&&'serviceWorker' in navigator&&!(window.claude&&window.claude.use);
const appInstallButton=()=>appCanInstall()&&!appInstalled()?'<button class="chip inst-pf" data-a="install-app">Install app</button>':'';
async function installLockInLah(){
  if(appInstall.prompt){
    const prompt=appInstall.prompt;appInstall.prompt=null;
    try{await prompt.prompt();return}catch{}
  }
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const steps=ios?'In Safari, open Share and choose <b>Add to Home Screen</b>.':/Android/i.test(navigator.userAgent)?
    'In Chrome, open the menu and choose <b>Add to Home screen</b>, then <b>Install</b>.':
    'Open your browser menu and choose <b>Install LockInLah</b> or <b>Install this site as an app</b>.';
  showModal('Install LockInLah',steps,'Done',()=>{});
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();appInstall.prompt=event});
/* sidebar: a small download icon beside the LockInLah title (phones keep the button in Profile) */
{const b=document.getElementById('nav-install');if(b)b.hidden=!(appCanInstall()&&!appInstalled())}
window.addEventListener('appinstalled',()=>{appInstall.prompt=null;document.querySelectorAll('[data-a="install-app"]').forEach(button=>button.remove())});
window.addEventListener('online',()=>{
  if(offlineAppSession&&AUTH_SCREEN.user){checkAppRegistration(AUTH_SCREEN.user);return}
  if(SY.user){awWatchHostedSync();mgWatchOtherSync();syncPush()}
});
if(appCanInstall()){
  appInstall.worker=navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>null);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{UPD.last=0;checkUpdateOnReturn()});
  navigator.serviceWorker.addEventListener('message',event=>{
    if(event.data==='open-notifs'&&SY.user&&!SY.user.isAnonymous){ntOpenModal('notifs');return}
    if(event.data==='open-daily-quiz'&&ENTERED&&typeof dailyQuizPage==='function'){VIEW='daily-quiz';dailyQuizPage();window.scrollTo(0,0);return}
    if(event.data==='open-timeline'&&SY.user&&!SY.user.isAnonymous){timetablePage()}
  });
}
const REMINDERS='amlq-sync-timeline-reminders';
