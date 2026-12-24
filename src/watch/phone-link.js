function bonusPhoneHelp(){
  return `<details class="bonus-phone">
    <summary>${ic('play')} Watch on your phone</summary>
    <p class="mut watch-laptop-only">Keep this tab open. Connect with the same account and choose a linked video on your phone.</p>
    <p class="mut watch-phone-only">Sign in to the same account and connect to your laptop while it’s sharing.</p>
    <div class="row"><button type="button" class="btn watch-phone-only" id="watch-live-connect">Connect to laptop</button>
      <button type="button" class="btn watch-laptop-only" id="watch-live-host" disabled>Start Live Watch</button>
      <button type="button" class="chip watch-phone-only" id="watch-live-join-button">Join with code</button></div>
  </details>`;
}
function bindBonusPhone(panel){
  panel.querySelector('#watch-live-connect').onclick=()=>watchLiveJoin('',true);
  panel.querySelector('#watch-live-join-button').onclick=()=>watchLiveJoin();
}
