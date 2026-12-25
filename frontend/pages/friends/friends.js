/* ---------- Friends (friend code + invite link) and online chess ---------- */
const CHESS_RESUME='rq-online-chess';
let PENDING_VIEW=null,PENDING_FRIEND=null,PENDING_CHESS=null,PENDING_TCG=null,FR={rows:null,invites:[],code:'',msg:'',busy:false},CHG={name:'',status:'',busy:false};
try{const q=new URLSearchParams(location.search),f=q.get('friend'),c=q.get('chess'),vw=q.get('view');if(vw&&/^[a-z0-9]{12}$/.test(vw))PENDING_VIEW=vw;
  if(f&&/^[A-Za-z0-9]{6}$/.test(f))PENDING_FRIEND=f.toUpperCase();
  const previous=JSON.parse(sessionStorage.getItem(CHESS_RESUME)||'null');
  if(c&&/^[a-z0-9]{10}$/.test(c))PENDING_CHESS=c;
  else if(previous?.until>Date.now()&&/^[a-z0-9]{10}$/.test(previous.id)&&!f&&!q.has('join')&&(!tabView||tabView.view==='chess'))PENDING_CHESS=previous.id;
  if(PENDING_CHESS===previous?.id)CHG.name=previous.name||'';
  const t=q.get('tcg');if(t&&/^[a-z0-9]{10}$/.test(t))PENDING_TCG=t;
  if(f||c||t){const u=new URL(location.href);u.searchParams.delete('tcg');u.searchParams.delete('friend');u.searchParams.delete('chess');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}}catch(e){}
const FCODE_KEY='amlq-friend-code';
/* what went wrong, in words a student can act on; the admin also sees the code */
const frOops=(what,e)=>{const code=String(e?.code||'').replace(/^.*\//,'');return code==='resource-exhausted'?'Friends are resting: today’s free database limit is used up. They come back at about 4 pm.':`${what}. ${navigator.onLine===false||code==='unavailable'?'Check your internet, then try again.':'Please try again in a moment.'}`+(typeof ISADMIN!=='undefined'&&ISADMIN&&code==='permission-denied'?' (Admin: the Firestore rules may need publishing.)':'')};
const signedUser=()=>!!(SY.user&&!SY.user.isAnonymous&&SY.fs&&SY.db);
/* what a page shows when it needs an account: why, and the button. The private copy cannot sign in, so it links to the website */
function signInBox(title,text){
  const web=typeof FIREBASE!=='undefined'&&FIREBASE&&!(window.claude&&window.claude.use);
  return `<section class="zone" style="max-width:560px"><h3>${title}</h3><p class="mut" style="margin:8px 0 14px">${text}</p>${web?'<button type="button" class="btn" data-a="see-login">Sign in</button>':'<a class="btn" href="https://hub234jq.github.io/LockInLah/" target="_blank" rel="noopener">Open the website</a>'}</section>`;
}
const myNick=()=>(firstName(SY.user?.displayName)||'Player').replace(/[^A-Za-z0-9 _-]/g,'').slice(0,24)||'Player';
const siteURL=()=>location.origin+location.pathname;
async function myFriendCode(){
  let c=ls.get(FCODE_KEY,'');
  for(let tries=0;tries<4;tries++){
    if(!/^[A-Z0-9]{6}$/.test(c))c=liveCode();
    try{await SY.fs.setDoc(SY.fs.doc(SY.db,'friendCodes',c),{uid:SY.user.uid,name:myNick()});ls.set(FCODE_KEY,c);return c}
    catch(e){if(e?.code!=='permission-denied')throw e;c=''}
  }
  throw {code:'no-code'};
}
/* Block: removes the friend on both sides and keeps them out, even if they still have your code. */
const FR_BLOCK='amlq-fr-blocked',frBlocked=()=>ls.get(FR_BLOCK,[]);
async function frBlock(uid,name){
  ls.set(FR_BLOCK,[...frBlocked().filter(x=>x.uid!==uid),{uid,name:String(name||'Someone').slice(0,24)}].slice(-200));
  frChatStop();FR.chat=null;await friendRemove(uid,name);
  FR.msg='Blocked '+name+'. They can’t message you or join your list.';friendsPage();
}
const FR_WHY=['Bullying or harassment','Sexual or violent content','Spam or a scam','Pretending to be someone else','Something else'];
function frReport(uid,name){
  let why=FR_WHY[0],block=true;
  const said=FRCHAT.uid===uid?FRCHAT.msgs.filter(m=>m.from===uid).slice(-5).map(m=>String(m.text).slice(0,200)):[];
  showModal('Report '+name,`<label class="lbl" for="fr-why">What is wrong?</label><select id="fr-why" style="width:100%;margin:6px 0 10px">${FR_WHY.map(x=>`<option>${x}</option>`).join('')}</select><label class="agree-row"><input type="checkbox" id="fr-also" checked><span>Block ${esc(name)} too</span></label><small class="mut">The site admins see your report${said.length?' and their last '+said.length+' message'+(said.length>1?'s':''):''}.</small>`,'Send report',async()=>{
    const fs=SY.fs;
    try{
      await fs.addDoc(fs.collection(SY.db,'feedback'),{uid:SY.user.uid,name:myNick(),kind:'other',text:('REPORT · '+why+'\nAbout: '+name+' ('+uid+')'+(said.length?'\nTheir last messages:\n- '+said.join('\n- '):'')).slice(0,2000),page:'friends',ver:APP_VER,ua:fbBrowser(),status:'new',at:fs.serverTimestamp()});
      if(block)await frBlock(uid,name);
      FR.msg='Report sent. Thank you.'+(block?' '+name+' is blocked.':'');
    }catch(e){FR.msg=frOops('The report was not sent',e)}
    friendsPage();
  },true);
  MODAL.addEventListener('change',event=>{if(event.target.id==='fr-why')why=event.target.value;if(event.target.id==='fr-also')block=event.target.checked});
}
async function friendsLoad(){
  if(!signedUser()||FR.busy)return;FR.busy=true;FR.bad='';
  const fs=SY.fs,me=SY.user.uid;
  try{
    const [code,snap,inv,tcgInv]=await Promise.all([myFriendCode(),fs.getDocs(fs.collection(SY.db,'friends',me,'list')),
      fs.getDocs(fs.query(fs.collection(SY.db,'chessGames'),fs.where('invite','==',me),fs.where('status','==','waiting'))).catch(()=>null),
      fs.getDocs(fs.query(fs.collection(SY.db,'tcgGames'),fs.where('invite','==',me),fs.where('status','==','waiting'))).catch(()=>null)]);
    FR.code=code;FR.rows=snap.docs.map(d=>({uid:d.id,...d.data()})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
    const out=new Set(frBlocked().map(x=>x.uid)),kept=game=>!out.has(game.w)&&!out.has(game.white)&&!out.has(game.p1)&&!out.has(game.host);
    for(const r of FR.rows)if(out.has(r.uid)){fs.deleteDoc(fs.doc(SY.db,'friends',me,'list',r.uid)).catch(()=>{});fs.deleteDoc(fs.doc(SY.db,'friends',r.uid,'list',me)).catch(()=>{})}
    FR.rows=FR.rows.filter(r=>!out.has(r.uid));
    FR.invites=inv?inv.docs.map(d=>({id:d.id,...d.data()})).filter(g=>(g.expiresAt?.toMillis?.()||0)>Date.now()&&kept(g)):[];
    FR.tcgInvites=tcgInv?tcgInv.docs.map(d=>({id:d.id,...d.data()})).filter(g=>(g.expiresAt?.toMillis?.()||0)>Date.now()&&kept(g)):[];
    if(FR.chat==='__first')FR.chat=FR.rows.length===1?FR.rows[0].uid:null;
    frLoadLast();void frSettleOpen();
  }catch(e){FR.bad=frOops('Your friends could not load',e);FR.rows=FR.rows||[]}
  FR.busy=false;
  if(PENDING_FRIEND){const c=PENDING_FRIEND;PENDING_FRIEND=null;return friendAdd(c)}
  if(VIEW==='friends')friendsPage();else if(VIEW==='chess'&&CH?.mode==='online'&&!CH.started)chessPage();
}
async function friendAdd(code){
  code=String(code||'').trim().toUpperCase();
  if(!/^[A-Z0-9]{6}$/.test(code)){FR.msg='Enter a 6-character friend code.';return friendsPage()}
  const fs=SY.fs,me=SY.user.uid;
  try{
    const d=await fs.getDoc(fs.doc(SY.db,'friendCodes',code));
    if(!d.exists()){FR.msg='No one has the code '+code+'.';return friendsPage()}
    const {uid,name}=d.data();
    if(uid===me){FR.msg='That is your own code. Send it to a friend instead.';return friendsPage()}
    if(frBlocked().some(x=>x.uid===uid)){FR.msg='You blocked '+name+'. Unblock them first.';return friendsPage()}
    if((FR.rows||[]).some(r=>r.uid===uid)){FR.msg=name+' is already your friend.';return friendsPage()}
    await fs.setDoc(fs.doc(SY.db,'friends',me,'list',uid),{name:String(name||'Friend').slice(0,24),at:fs.serverTimestamp()});
    /* the code proves they shared it with you (checked by the Firestore rules) */
    await fs.setDoc(fs.doc(SY.db,'friends',uid,'list',me),{name:myNick(),at:fs.serverTimestamp(),code});
    FR.msg='🎉 '+name+' is now your friend.';FR.rows=null;
  }catch(e){FR.msg=frOops('Your friend was not added',e)}
  friendsPage();
}
async function friendRemove(uid,name){
  FR.del=null;
  const fs=SY.fs,me=SY.user.uid;
  try{await fs.deleteDoc(fs.doc(SY.db,'friends',me,'list',uid));await fs.deleteDoc(fs.doc(SY.db,'friends',uid,'list',me)).catch(()=>{});FR.rows=(FR.rows||[]).filter(r=>r.uid!==uid);FR.msg='Removed '+name+'.'}
  catch(e){FR.msg=frOops(name+' was not removed',e)}
  friendsPage();
}
function friendsPage(){
  VIEW='friends';RV=null;
  const head=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" data-a="profile" title="Back to Profile" aria-label="Back to Profile"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>👥 Friends</h2></div><div class="row" style="gap:6px;align-items:center">${signedUser()?`<button type="button" class="chip${ls.get('amlq-nudge-mute',false)?' on':''}" data-a="fr-nudge-mute" title="Mute incoming friend nudges" style="min-height:34px;font-size:12px">${ls.get('amlq-nudge-mute',false)?'🔕 Nudges muted':'🔔 Nudges on'}</button><button class="backbtn" data-a="fr-refresh" title="Refresh" aria-label="Refresh"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`:''}</div></div>`;
  if(!signedUser()){app.innerHTML=head+signInBox('Sign in to add friends','Then you can chat, send a quiz, and play chess or Pokémon cards together.');return}
  if(FR.rows==null&&!FR.busy)friendsLoad();
  const link=FR.code?siteURL()+'?friend='+FR.code:'';
  const av=n=>`<span class="adm-av">${esc(String(n||'?').trim().charAt(0).toUpperCase()||'?')}</span>`;
  const inv=(FR.invites.length?`<section class="zone fr-inv"><p class="lbl" style="margin:0 0 8px">♟️ Chess challenges</p><div class="adm-list">${FR.invites.map(g=>`<div class="adm-row">${av(g.wName)}<div class="adm-who"><b>${esc(g.wName||'A friend')}</b><span class="mut">challenged you to chess</span></div><div class="adm-act"><button class="btn" data-a="fr-accept" data-v="${esc(g.id)}">Play</button></div></div>`).join('')}</div></section><div class="gap"></div>`:'')
    +((FR.tcgInvites||[]).length?`<section class="zone fr-inv"><p class="lbl" style="margin:0 0 8px">🎴 Pokémon TCG challenges</p><div class="adm-list">${FR.tcgInvites.map(g=>`<div class="adm-row">${av(g.p1Name)}<div class="adm-who"><b>${esc(g.p1Name||'A friend')}</b><span class="mut">challenged you to a Pokémon TCG battle</span></div><div class="adm-act"><button class="btn" data-a="fr-tcg-accept" data-v="${esc(g.id)}">Battle</button></div></div>`).join('')}</div></section><div class="gap"></div>`:'');
  const since=r=>{const d=r.at?.toDate?.();return d?'Friends since '+d.toLocaleDateString([],{day:'numeric',month:'short',year:d.getFullYear()===new Date().getFullYear()?undefined:'numeric'}):'Friend'};
  const playBtn=(r,g,cls='')=>`<button class="${cls||'chip'}" data-a="fr-play" data-game="${g.id}" data-uid="${esc(r.uid)}" data-name="${esc(r.name||'Friend')}">${ic(g.icon)} ${g.name}</button>`;
  /* chat with one friend */
  const chatFriend=FR.chat&&(FR.rows||[]).find(r=>r.uid===FR.chat);
  if(chatFriend){
    const n=chatFriend.name||'Friend';
    app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" data-a="fr-chat-close" title="Back to Friends" aria-label="Back to Friends"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>${av(n)}<div><h2 class="fr-chat-name">${esc(n)}</h2><p class="mut" style="margin:0;font-size:13px">${esc(since(chatFriend))}</p></div></div><button class="chip fr-nudge1" data-a="fr-nudge" data-uid="${esc(chatFriend.uid)}" data-name="${esc(n)}" title="Nudge" aria-label="Nudge ${esc(n)}">${ic('bell')} <span>Nudge</span></button><details class="sem-filter fr-menu"><summary class="chip fr-ico" title="More" aria-label="More for ${esc(n)}">⋯</summary><div><button class="chip" data-a="fr-report" data-uid="${esc(chatFriend.uid)}" data-name="${esc(n)}">Report</button><button class="chip fr-x2" data-a="fr-block" data-uid="${esc(chatFriend.uid)}" data-name="${esc(n)}">Block</button></div></details></div>
      <section class="zone fr-chat">${FEAT.games?`<div class="fr-games" aria-label="Games to play together">${FR_GAMES.map(g=>{const c=frScore(chatFriend.uid,g.id);return `<button data-a="fr-play" data-game="${g.id}" data-uid="${esc(chatFriend.uid)}" data-name="${esc(n)}"><span>${ic(g.icon)}</span><b>${g.name}</b><small>${g.id==='quiz'?'Host a quiz':c.w+c.l+c.d?`${c.w} won, ${c.l} lost${c.d?`, ${c.d} drawn`:''}`:'Not played yet'}</small></button>`}).join('')}</div>`:''}<div id="fr-msgs" class="fr-msgs" role="log" aria-live="polite" aria-label="Messages with ${esc(n)}"><p class="mut fr-chat-empty">Loading messages…</p></div>
      <form id="fr-send" class="fr-send"><input id="fr-text" maxlength="1000" placeholder="Message ${esc(n)}" aria-label="Message ${esc(n)}" autocomplete="off"><button class="btn" type="submit" aria-label="Send">Send</button></form></section>`;
    document.getElementById('fr-send').addEventListener('submit',e=>{e.preventDefault();const input=document.getElementById('fr-text');frChatSend(input.value);input.value='';input.focus()});
    frChatStart(chatFriend.uid);frChatPaint();
    if(matchMedia('(pointer:fine)').matches)document.getElementById('fr-text')?.focus({preventScroll:true}); // on a phone the keyboard would cover the chat
    return;
  }
  if(FRCHAT.uid)frChatStop();
  const row=r=>{const n=r.name||'Friend',unread=FR.last?.[r.uid];
    if(FR.del===r.uid)return `<div class="fr-row fr-confirm" data-name="${esc(n.toLowerCase())}">${av(n)}<div class="adm-who"><b>Remove ${esc(n)}?</b><span class="mut">You can add them again with their code.</span></div><div class="adm-act"><button class="chip fr-danger" data-a="fr-remove-yes" data-uid="${esc(r.uid)}" data-name="${esc(n)}">Remove</button><button class="chip" data-a="fr-remove-no">Cancel</button></div></div>`;
    return `<div class="fr-row${unread?' unread':''}" data-name="${esc(n.toLowerCase())}">${av(n)}<button class="fr-open" data-a="fr-chat" data-uid="${esc(r.uid)}"><b>${esc(n)}${unread?'<i class="fr-dot" aria-label="New message"></i>':''}</b><span class="mut">${unread?esc(frInviteOf(unread)?'Invited you to play '+frInviteOf(unread).name:String(unread).slice(0,70)):esc(frScoreLine(r.uid)||since(r))}</span></button><div class="adm-act"><button class="${unread?'btn':'chip'} fr-chatbtn" data-a="fr-chat" data-uid="${esc(r.uid)}">${ic('chat')}<span>Chat</span></button>${FEAT.games?`<details class="sem-filter fr-menu"><summary class="chip">${ic('gamepad')} Play</summary><div>${FR_GAMES.map(g=>playBtn(r,g)).join('')}</div></details>`:''}<details class="sem-filter fr-menu"><summary class="chip fr-ico" title="More" aria-label="More for ${esc(n)}">⋯</summary><div><button class="chip" data-a="fr-nudge" data-uid="${esc(r.uid)}" data-name="${esc(n)}">${ic('bell')} Nudge</button><button class="chip fr-x2" data-a="fr-report" data-uid="${esc(r.uid)}" data-name="${esc(n)}">Report</button><button class="chip fr-x2" data-a="fr-block" data-uid="${esc(r.uid)}" data-name="${esc(n)}">Block</button><button class="chip fr-x2" data-a="fr-remove" data-uid="${esc(r.uid)}">${ic('trash')} Remove</button></div></details></div></div>`};
  const list=FR.bad&&!FR.rows?.length?`<div class="fr-empty"><p style="margin:0 0 12px" role="alert">${esc(FR.bad)}</p><button class="btn" data-a="fr-refresh">Try again</button></div>`
    :FR.rows==null?'<p class="mut" style="margin:0">Loading…</p>'
    :FR.rows.length?`<div class="fr-list">${FR.rows.map(row).join('')}</div><p class="mut fr-none" hidden style="margin:8px 0 0">No friend matches that name.</p>`
    :`<div class="fr-empty"><p style="font-size:34px;margin:0">👋</p><p style="margin:6px 0 4px"><b>No friends yet</b></p><p class="mut" style="margin:0">Share your invite link below. When they open it and sign in, you're friends.</p></div>`;
  app.innerHTML=head+`${FR.msg?`<p class="fr-msg" role="status">${esc(FR.msg)}</p>`:''}${inv}
    <section class="zone"><div class="fr-list-head"><h3 style="margin:0">Your friends${FR.rows?.length?` <span class="mut" style="font-weight:600">· ${FR.rows.length}</span>`:''}</h3>${FR.rows?.length>3?'<input id="fr-search" class="adm-q" type="search" placeholder="Search friends" aria-label="Search friends" autocomplete="off">':''}</div>${list}</section>
    <div class="gap"></div>
    ${FEAT.games?`<section class="zone fr-linkbox"><div><h3 style="margin:0">Play with anyone</h3><p class="mut" style="margin:2px 0 0;font-size:13.5px">Send a link. They pick a nickname and play, with no account.</p></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-a="fr-link" data-game="tcg">${ic('cards')} Pokémon cards</button><button class="btn" data-a="fr-link" data-game="chess">${ic('pawn')} Chess</button></div></section><div class="gap"></div>`:''}
    <section class="zone fr-addbox">
      <div class="fr-half"><p class="lbl">Your code</p><div class="fr-codeline"><span class="fr-code" aria-label="Your friend code">${FR.code?esc(FR.code):'······'}</span><button class="chip fr-ico" data-a="fr-copycode" ${FR.code?'':'disabled'} title="Copy code" aria-label="Copy code">${ic('copy')}</button></div>
        <div class="row"><button class="btn" data-a="fr-copylink" ${link?'':'disabled'}>${ic('link')} Copy invite link</button>${navigator.share?`<button class="chip" data-a="fr-share" ${link?'':'disabled'}>${ic('share')} Share</button>`:''}</div></div>
      <div class="fr-half"><p class="lbl">Add a friend</p><form id="fr-add-form" class="fr-add"><input id="fr-code" class="adm-q" maxlength="6" placeholder="Their code" aria-label="Friend's 6-character code" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn" type="submit">Add</button></form><p class="mut fr-hint">Their code is on their Friends page.</p></div>
    </section>${frBlocked().length?`<details class="zone" style="margin-top:14px"><summary>Blocked people (${frBlocked().length})</summary>${frBlocked().map(x=>`<div class="row" style="align-items:center;justify-content:space-between;margin-top:8px"><b>${esc(x.name)}</b><button class="chip" data-a="fr-unblock" data-uid="${esc(x.uid)}">Unblock</button></div>`).join('')}</details>`:''}`;
  document.getElementById('fr-add-form')?.addEventListener('submit',e=>{e.preventDefault();friendAdd(document.getElementById('fr-code').value)});
  document.getElementById('fr-search')?.addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();let shown=0;app.querySelectorAll('.fr-row').forEach(el=>{const ok=!q||el.dataset.name.includes(q);el.hidden=!ok;if(ok)shown++});const none=app.querySelector('.fr-none');if(none)none.hidden=shown>0});
}
