/* ---------- Games with friends: invites in the chat, and the score of every round ----------
   Each player's own device writes down the result once per match, so the same match can never count twice. */
const FR_GAMES=[{id:'tcg',name:'Pokémon cards',icon:'cards'},{id:'chess',name:'Chess',icon:'pawn'},{id:'quiz',name:'Live quiz',icon:'gamepad'}];
const FR_REC='amlq-fr-record',FR_OPEN='amlq-fr-open',FR_STAKE=50;
const frRecs=()=>{const x=ls.get(FR_REC,{});return x&&typeof x==='object'&&!Array.isArray(x)?x:{}};
function frScore(uid,game){
  const t=frRecs()[uid]?.t||{},sum={w:0,l:0,d:0};
  Object.keys(t).forEach(g=>{if(!game||g===game)for(const k of 'wld')sum[k]+=Number(t[g][k])||0});
  return sum;
}
const frScoreLine=uid=>{const c=frScore(uid);return c.w+c.l+c.d?`${c.w} won, ${c.l} lost${c.d?`, ${c.d} drawn`:''} against them`:''};
async function frIsFriend(uid){
  if(!uid||!signedUser())return false;
  if((FR.rows||[]).some(r=>r.uid===uid))return true;
  if(FR.rows)return false;
  try{return (await SY.fs.getDoc(SY.fs.doc(SY.db,'friends',SY.user.uid,'list',uid))).exists()}catch{return false}
}
/* The winner gets 50 coins and the loser loses 50 (or what they have left). Only between friends. */
async function frRecordResult({game,room,uid,name,result}){
  if(!signedUser()||!room||!await frIsFriend(uid))return null;
  frForgetOpen(room);
  const all=frRecs(),r=all[uid]||{t:{},g:[]};r.t||={};r.g=Array.isArray(r.g)?r.g:[];
  let one=r.g.find(x=>x.id===room);
  if(!one){
    let c=0;
    if(result==='w')c=addCoins(FR_STAKE);
    if(result==='l'){c=-Math.min(FR_STAKE,coins());if(c)spendCoins(-c)}
    const t=r.t[game]||={w:0,l:0,d:0};t[result]++;
    one={id:room,game,r:result,at:Date.now(),c};
    r.g=[one,...r.g].slice(0,30);if(name)r.name=String(name).slice(0,24);
    all[uid]=r;ls.set(FR_REC,all);
  }
  const k=frScore(uid,game);
  return {coins:one.c,score:`You ${k.w} – ${k.l} ${r.name||name||'Friend'}`};
}
/* Matches still open on this device. If one ended while the page was closed, its result is added next time. */
const frOpen=()=>{const x=ls.get(FR_OPEN,[]);return Array.isArray(x)?x:[]};
function frRememberOpen(m){ls.set(FR_OPEN,[{...m,at:Date.now()},...frOpen().filter(x=>x.id!==m.id)].slice(0,8))}
function frForgetOpen(id){const x=frOpen();if(x.some(m=>m.id===id))ls.set(FR_OPEN,x.filter(m=>m.id!==id))}
async function frSettleOpen(){
  for(const m of frOpen()){
    if(Date.now()-m.at>36*3600000){frForgetOpen(m.id);continue}
    if(CH?.online?.id===m.id)continue;
    try{
      const me=SY.user.uid,d=(await SY.fs.getDoc(SY.fs.doc(SY.db,m.game==='tcg'?'tcgGames':'chessGames',m.id))).data();
      if(!d){frForgetOpen(m.id);continue}
      let won='';
      if(m.game==='tcg'){if(d.status!=='done')continue;won=d.winner===(d.p1===me?'p1':'p2')?'w':'l'}
      else{if(d.status!=='over')continue;const w=/^White/.test(d.result)?d.w:/^Black/.test(d.result)?d.b:'';won=!w?'d':w===me?'w':'l'}
      await frRecordResult({game:m.game,room:m.id,uid:m.uid,name:m.name,result:won});
    }catch{return}
  }
}
/* An invite is a normal chat message with a game link; the chat shows it as a card. */
async function frSendInvite(uid,game,url){
  const g=FR_GAMES.find(x=>x.id===game);if(!uid||!g||!signedUser())return;
  try{await SY.fs.addDoc(SY.fs.collection(SY.db,'chats',chatId(uid),'messages'),{from:SY.user.uid,text:`Let’s play ${g.name}! ${url}`,at:SY.fs.serverTimestamp()})}catch{}
}
function frInviteOf(text){
  const m=/https?:\/\/\S*[?&](tcg|chess|join)=([A-Za-z0-9]{6,10})\s*$/.exec(String(text||''));if(!m)return null;
  const g=FR_GAMES.find(x=>x.id===(m[1]==='join'?'quiz':m[1]));
  return g&&new RegExp(m[1]==='join'?'^[A-Z0-9]{6}$':'^[a-z0-9]{10}$').test(m[2])?{...g,code:m[2]}:null;
}
function frInviteHTML(m,mine){
  const g=frInviteOf(m.text);if(!g)return '';
  const uid=FRCHAT.uid,done=(frRecs()[uid]?.g||[]).find(x=>x.id===g.code),old=Date.now()-(m.at?.toMillis?.()||Date.now())>(g.id==='quiz'?4:24)*3600000;
  const end=done?(done.r==='w'?'You won':done.r==='l'?'You lost':'Draw')+(done.c?`, ${done.c>0?'+':'−'}${Math.abs(done.c)} coins`:''):old?'Ended':'';
  return `<div class="fr-invite"><span>${ic(g.icon)}</span><div><b>${g.name}</b><small>${end||(mine?'You sent an invite':'Wants to play with you')}</small></div>${end||mine&&g.id==='quiz'?'':`<button class="btn" data-a="fr-join" data-game="${g.id}" data-v="${esc(g.code)}">${mine?'Open':'Join'}</button>`}</div>`;
}
function frPlay(game,uid='',name=''){
  if(game==='tcg')return window.tcgOnlineCreate?.(uid,name);
  if(game==='chess')return chOnlineCreate(uid,name);
  if(!liveAccess()){FR.msg='Live quiz is not open for your account.';FR.chat=null;return friendsPage()}
  FR.quizFor=uid;openLiveGame('','school');
}
window.tcgMatchClosed=uid=>{
  if(GUEST){GUEST=false;CHG.status='';VIEW='gate';return gate()}
  if(uid&&(FR.rows||[]).some(r=>r.uid===uid)){FR.chat=uid;friendsPage();return}
  window.tcgPage();
};
Object.assign(window,{myNick,signedUser});
/* friend chat: chats/{uidA_uidB}/messages, live while the chat is open */
const CHAT_SEEN='lil-chat-seen';
const chatId=uid=>[SY.user.uid,uid].sort().join('_');
let FRCHAT={uid:null,unsub:null,msgs:[],err:''};
function frChatStop(){try{FRCHAT.unsub?.()}catch{}FRCHAT={uid:null,unsub:null,msgs:[],err:''}}
function frChatStart(uid){
  if(FRCHAT.uid===uid&&FRCHAT.unsub)return;
  frChatStop();FRCHAT.uid=uid;
  const fs=SY.fs,q=fs.query(fs.collection(SY.db,'chats',chatId(uid),'messages'),fs.orderBy('at','asc'),fs.limitToLast(100));
  FRCHAT.unsub=fs.onSnapshot(q,snap=>{
    if(VIEW!=='friends'||FR.chat!==uid){frChatStop();return}
    FRCHAT.err='';FRCHAT.msgs=snap.docs.map(d=>({id:d.id,...d.data({serverTimestamps:'estimate'})}));frChatPaint();
  },e=>{FRCHAT.err=e?.code||'error';frChatPaint()});
}
/* web addresses in a message can be tapped; everything else stays plain text */
const frLinks=text=>String(text||'').split(/(https?:\/\/[^\s<>"']+)/g).map((part,i)=>{if(i%2===0)return esc(part);const end=part.match(/[.,!?)]*$/)[0],url=part.slice(0,part.length-end.length);return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(url)}</a>${esc(end)}`}).join('');
function frChatPaint(){
  const box=document.getElementById('fr-msgs');if(!box||!FRCHAT.uid)return;
  const me=SY.user.uid;
  if(FRCHAT.err){box.innerHTML=`<p class="mut fr-chat-empty">${esc(frOops('The chat could not load',{code:FRCHAT.err}))}</p>`;return}
  if(!FRCHAT.unsub&&!FRCHAT.msgs.length)return;
  let lastDay='';
  box.innerHTML=FRCHAT.msgs.length?FRCHAT.msgs.map(m=>{
    const t=m.at?.toDate?.(),mine=m.from===me,day=t?t.toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'}):'';
    const sep=day&&day!==lastDay?`<p class="fr-day">${esc(day)}</p>`:'';if(day)lastDay=day;
    return `${sep}<div class="fr-bub${mine?' me':''}">${frInviteHTML(m,mine)||`<p>${frLinks(m.text)}</p>`}<small>${t?t.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'Sending…'}</small></div>`}).join('')
    :`<p class="mut fr-chat-empty">No messages yet. Say hi 👋</p>`;
  box.scrollTop=box.scrollHeight;
  const seen=ls.get(CHAT_SEEN,{});seen[chatId(FRCHAT.uid)]=Date.now();ls.set(CHAT_SEEN,seen);
  if(FR.last?.[FRCHAT.uid]){delete FR.last[FRCHAT.uid];FR.unread=Object.keys(FR.last).length}
}
async function frChatSend(text){
  text=String(text||'').trim().slice(0,1000);if(!text||!FRCHAT.uid)return;
  if(!AGREE.ok()&&!window.claude?.use){agreeCard();FRCHAT.hold=text;const input=document.getElementById('fr-text');setTimeout(()=>{if(input)input.value=text});return}
  const fs=SY.fs;
  try{await fs.addDoc(fs.collection(SY.db,'chats',chatId(FRCHAT.uid),'messages'),{from:SY.user.uid,text,at:fs.serverTimestamp()})}
  catch(e){const input=document.getElementById('fr-text');if(input&&!input.value)input.value=text;tellUser('Message not sent',frOops('Your words are still in the box',e))} // nothing typed is lost
}
/* newest message per friend, for the unread dot */
async function frLoadLast(){
  if(!signedUser())return;
  const fs=SY.fs,me=SY.user.uid,seen=ls.get(CHAT_SEEN,{}),last={};
  await Promise.all((FR.rows||[]).map(async r=>{try{
    const snap=await fs.getDocs(fs.query(fs.collection(SY.db,'chats',chatId(r.uid),'messages'),fs.orderBy('at','desc'),fs.limit(1)));
    const d=snap.docs[0]?.data();const ms=d?.at?.toMillis?.()||0;
    if(d&&d.from!==me&&ms>(seen[chatId(r.uid)]||0))last[r.uid]=d.text;
  }catch{}}));
  FR.last=last;FR.unread=Object.keys(last).length;
  if(VIEW==='friends'&&!FR.chat)friendsPage();
}
function friendsAction(a,b){
  if(a==='friends'){FR.msg='';FR.rows=null;FR.chat=null;friendsPage();window.scrollTo(0,0);return}
  if(a==='fr-chat'){FR.chat=b.dataset.uid;FR.msg='';friendsPage();window.scrollTo(0,0);return}
  if(a==='fr-chat-close'){FR.chat=null;frChatStop();friendsPage();window.scrollTo(0,0);return}
  if(a==='fr-refresh'){FR.rows=null;FR.msg='';return friendsPage()}
  if(a==='fr-copylink'&&FR.code){navigator.clipboard?.writeText(siteURL()+'?friend='+FR.code);FR.msg='Invite link copied. Send it to your friend.';return friendsPage()}
  if(a==='fr-copycode'&&FR.code){navigator.clipboard?.writeText(FR.code);FR.msg='Code copied.';return friendsPage()}
  if(a==='fr-add')return friendAdd(document.getElementById('fr-code')?.value);
  if(a==='fr-remove'){FR.del=b.dataset.uid;FR.msg='';friendsPage();return app.querySelector('[data-a=fr-remove-no]')?.focus()}
  if(a==='fr-report')return frReport(b.dataset.uid,b.dataset.name||'Friend');
  if(a==='fr-block')return showModal('Block '+(b.dataset.name||'Friend')+'?','They are removed from your friends and can’t message you.','Block',()=>frBlock(b.dataset.uid,b.dataset.name||'Friend'),true);
  if(a==='fr-unblock'){ls.set(FR_BLOCK,frBlocked().filter(x=>x.uid!==b.dataset.uid));FR.msg='Unblocked. Add them again with their code.';return friendsPage()}
  if(a==='fr-remove-no'){FR.del=null;return friendsPage()}
  if(a==='fr-remove-yes')return friendRemove(b.dataset.uid,b.dataset.name);
  if(a==='fr-share'&&FR.code){navigator.share?.({title:'Add me on LockInLah',text:'Add me as a friend on LockInLah (code '+FR.code+')',url:siteURL()+'?friend='+FR.code}).catch(()=>{});return}
  if(a==='fr-play'||a==='fr-link')return frPlay(b.dataset.game,b.dataset.uid,b.dataset.name);
  if(a==='fr-join')return b.dataset.game==='tcg'?window.tcgOnlineJoin?.(b.dataset.v):b.dataset.game==='chess'?chOnlineJoin(b.dataset.v):openLiveGame(b.dataset.v,undefined,{joinOnly:true,autoJoin:true});
  if(a==='fr-challenge')return chOnlineCreate(b.dataset.uid,b.dataset.name);
  if(a==='fr-nudge-mute'){ls.set('amlq-nudge-mute',!ls.get('amlq-nudge-mute',false));return friendsPage()}
  if(a==='fr-nudge')return frOpenNudgeModal(b.dataset.uid,b.dataset.name||'Friend');
  if(a==='fr-accept')return chOnlineJoin(b.dataset.v);
  if(a==='fr-tcg-challenge')return typeof window.tcgOnlineCreate==='function'&&window.tcgOnlineCreate(b.dataset.uid,b.dataset.name,myNick());
  if(a==='fr-tcg-accept')return typeof window.tcgOnlineJoin==='function'&&window.tcgOnlineJoin(b.dataset.v);
  if(a==='fr-chess-guest')return chGuestJoin();
}
/* online chess: chessGames/{id}; white creates, black joins (a friend, or anyone with the link) */
const chRef=id=>SY.fs.doc(SY.db,'chessGames',id);
function chGameId(){const a='abcdefghijkmnpqrstuvwxyz23456789';return Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>a[n%32]).join('')}
const chLink=id=>siteURL()+'?chess='+id;
function chForgetRoom(){try{sessionStorage.removeItem(CHESS_RESUME)}catch{}}
function chRememberRoom(room){
  try{sessionStorage.setItem(CHESS_RESUME,JSON.stringify({id:room.id,name:CHG.name,until:room.until||Date.now()+24*3600000}))}catch{}
}
function chOnlineStop(){try{CH?.online?.unsub?.()}catch{}}
async function chOnlineCreate(invite,inviteName){
  if(!signedUser()){tellUser('Sign in first','Sign in with Google to play online.');return}
  chNew('online',CH?.level||2);const st=CH;
  const id=chGameId(),fs=SY.fs;
  try{await fs.setDoc(chRef(id),{w:SY.user.uid,b:'',wName:myNick(),bName:'',invite:invite||'',board:st.b.map(x=>x||''),turn:'w',castle:st.castle,ep:-1,last:null,moves:0,status:'waiting',result:'',expiresAt:fs.Timestamp.fromMillis(Date.now()+24*3600000)})}
  catch(e){tellUser('No game yet',e?.code==='resource-exhausted'?'Today’s free limit for online games is used up. It opens again at about 4 pm.':frOops('Could not create the game',e));return}
  if(CH!==st)return;
  if(invite){frRememberOpen({id,game:'chess',uid:invite,name:inviteName});void frSendInvite(invite,'chess',chLink(id))}
  chOnlineListen(id,'w',inviteName||'');VIEW='chess';chessPage();window.scrollTo(0,0);
}
async function chOnlineJoin(id,name){
  const fs=SY.fs,me=SY.user?.uid;if(!me)return;
  try{
    const g=(await fs.getDoc(chRef(id))).data();
    if(!g)throw {msg:'This chess game was not found or has ended.'};
    if((g.expiresAt?.toMillis?.()||0)<Date.now())throw {msg:'This chess game has expired.'};
    if(g.w===me||g.b===me){chNew('online');chOnlineListen(id,g.w===me?'w':'b');VIEW='chess';return chessPage()}
    if(g.status!=='waiting'||g.b)throw {msg:'This game already has two players.'};
    if(g.invite&&g.invite!==me)throw {msg:'This game was made for someone else.'};
    await fs.updateDoc(chRef(id),{b:me,bName:(name||myNick()).slice(0,24),status:'playing'});
    chNew('online');chOnlineListen(id,'b');VIEW='chess';chessPage();window.scrollTo(0,0);
  }catch(e){
    if(e?.msg)chForgetRoom();
    const m=e?.msg||frOops('Could not join',e);
    if(GUEST||VIEW==='gate'){CHG.status=m;CHG.busy=false;return gate()}
    tellUser('Could not join',m);if(VIEW==='home'&&!app.querySelector('.dashboard-head'))home();
  }
}
// The existing last-move field carries a bounded replay log and its opening position.
const CH_LOG_LIMIT=1024;
function chReadPosition(row){
  const board=row?.board,keys=['wK','wQ','bK','bQ'];
  if(!Array.isArray(board)||board.length!==64||!board.every(p=>typeof p==='string'&&(p===''||/^[wb][KQRBNP]$/.test(p)))||
     !board.includes('wK')||!board.includes('bK')||!['w','b'].includes(row.turn)||
     !Number.isInteger(row.ep)||row.ep< -1||row.ep>63||!keys.every(k=>[0,1].includes(row.castle?.[k])))return null;
  return {b:board.map(p=>p||null),turn:row.turn,castle:row.castle,ep:row.ep};
}
const chPackPosition=st=>({board:st.b.map(p=>p||''),turn:st.turn,castle:st.castle,ep:st.ep});
const chPackMove=m=>({from:m.from,to:m.to,...(m.promo?{promo:m.promo}:{})});
const chFindMove=(st,move,promotion=move?.promo)=>move&&chLegal(st).find(m=>m.from===move.from&&m.to===move.to&&(m.promo||'')===(promotion||''));
function chSamePosition(a,b){
  return a.turn===b.turn&&a.ep===b.ep&&Object.keys(a.castle).every(k=>a.castle[k]===b.castle[k])&&a.b.every((p,i)=>p===b.b[i]);
}
function chLog(room){
  const log=room.last?.log,base=room.last?.base;
  if(!Array.isArray(log)||!log.length||log.length>CH_LOG_LIMIT||!Number.isSafeInteger(base?.at)||base.at<0||base.at+log.length!==room.moves)return null;
  const position=chReadPosition(base);
  return position?{log,base,position}:null;
}
function chReplay(room,current){
  const history=chLog(room);
  if(!history)return null;
  const hist=[];let st=history.position;
  for(const item of history.log){
    const move=chFindMove(st,item);if(!move)return null;
    hist.push(chHistoryEntry(st,move));
    st={...chApply(st,move),last:move};
  }
  return chSamePosition(st,current)?{hist,last:st.last,historyOffset:history.base.at}:null;
}
function chRoomMove(room,st,move){
  const stored=chLog(room);
  let base=stored?.base||{at:room.moves,...chPackPosition(st)},log=stored?.log.slice()||[];
  if(log.length===CH_LOG_LIMIT){
    const first=chFindMove(stored.position,log.shift());
    if(first)base={at:base.at+1,...chPackPosition(chApply(stored.position,first))};
    else{base={at:room.moves,...chPackPosition(st)};log=[]}
  }
  const next=chApply(st,move),last=chPackMove(move),{result}=chPositionStatus(next);
  log.push(last);
  return {...chPackPosition(next),moves:room.moves+1,last:{...last,log,base},...(result?{status:'over',result}:{})};
}
function chOnlineListen(id,me,inviteName){
  const st=CH;st.mode='online';st.you=me;st.started=true;
  const o=st.online={id,me,status:'waiting',wName:me==='w'?myNick():'',bName:inviteName||'',moves:0,result:'',loaded:false};
  chRememberRoom(o);
  o.unsub=SY.fs.onSnapshot(chRef(id),snap=>{
    if(CH!==st)return;
    const room=snap.data();
    if(!room){if(snap.metadata?.fromCache)return;o.status='gone';o.pending=null;chForgetRoom();if(VIEW==='chess')chessPage();return}
    if(o.loaded&&room.moves<o.moves)return;
    const current=chReadPosition(room);
    if(!current||!Number.isSafeInteger(room.moves)||room.moves<0){
      o.err='Could not read this game position.';if(VIEW==='chess')chessPage();return;
    }
    o.uid=(me==='w'?room.b:room.w)||o.uid;
    Object.assign(o,{status:room.status,wName:room.wName||o.wName,bName:room.bName||o.bName,result:room.result});
    const until=room.expiresAt?.toMillis?.();
    if(until&&o.until!==until){o.until=until;chRememberRoom(o)}
    if(!o.loaded||room.moves>o.moves){
      let move=null;
      if(o.loaded&&room.moves===o.moves+1){
        const last=room.last,promo=last?.promo||(st.b[last?.from]?.[1]==='P'&&(last.to>>3)===(st.turn==='w'?0:7)?room.board[last.to]?.[1]:null);
        move=chFindMove(st,last,promo);
        if(move&&!chSamePosition(chApply(st,move),current))move=null;
      }
      if(move)chMove(move);
      else{
        const replay=chReplay(room,current);
        const reviewing=st.viewPly==null?null:(st.historyOffset||0)+st.viewPly;
        Object.assign(st,current,replay||{hist:[],last:room.last?chPackMove(room.last):null,historyOffset:room.moves},
          {sel:-1,moves:[],anim:null,marks:[],queueFrom:null});
        const offset=st.historyOffset||0;
        st.viewPly=reviewing!=null&&reviewing>=offset&&reviewing<offset+st.hist.length?reviewing-offset:null;
      }
      o.moves=room.moves;o.loaded=true;o.pending=null;o.err='';
    }
    if(room.status==='over'&&!st.over)st.over=room.result||'Game over';
    if(st.over&&!st.paid&&o.uid){st.paid=true;const w=st.over.startsWith('White')?'w':st.over.startsWith('Black')?'b':'';
      void frRecordResult({game:'chess',room:id,uid:o.uid,name:me==='w'?o.bName:o.wName,result:!w?'d':w===me?'w':'l'}).then(r=>{if(r&&CH===st){st.friendResult=r;if(VIEW==='chess')chessPage()}})}
    if(!chPlayQueued()&&VIEW==='chess')chessPage();
  },()=>{if(CH!==st)return;o.status='gone';o.pending=null;if(VIEW==='chess')chessPage()});
}
/* Mobile data drops for a few seconds at a time: wait for the connection and try again before giving up. */
async function netRetry(run){
  for(let i=0;;i++){
    try{return await run()}
    catch(e){
      if(i>=4||e?.message==='stale-move'||['permission-denied','resource-exhausted','not-found'].includes(e?.code))throw e;
      await new Promise(done=>{if(navigator.onLine)return setTimeout(done,700*2**i);addEventListener('online',done,{once:true});setTimeout(done,20000)});
    }
  }
}
async function chOnlinePush(st,move){
  const o=st.online,fs=SY.fs,ref=chRef(o.id),uid=SY.user?.uid,expected=o.moves;
  o.pending=expected;o.err='';
  if(VIEW==='chess')chessPage();
  try{
    await netRetry(()=>fs.runTransaction(SY.db,async tx=>{
      const room=(await tx.get(ref)).data();
      if(!room||room.status!=='playing'||room.moves!==expected||room[room.turn]!==uid||room.turn!==o.me)throw new Error('stale-move');
      const current=chReadPosition(room),legal=current&&chFindMove(current,move);
      if(!legal)throw new Error('stale-move');
      tx.update(ref,chRoomMove(room,current,legal));
    }));
  }catch(error){
    if(CH!==st||o.pending!==expected)return;
    o.pending=null;
    o.err=error.message==='stale-move'?'The board changed. Check the position and try again.':error.code==='resource-exhausted'?'Today’s free limit for online games is used up. Your game is saved. Carry on after about 4 pm.':'Your move did not send. Try it again.';
    if(VIEW==='chess')chessPage();
  }
}
async function chOnlineEnd(sure){
  const st=CH,o=st?.online;if(!o)return;
  if(o.status==='playing'&&!st.over){if(sure!==true){showModal('Resign this game?','Your friend wins.','Resign',()=>{if(CH===st)void chOnlineEnd(true)},true);return}
    const res=(st.you==='w'?'Black':'White')+' wins ('+myNick()+' resigned)';
    try{await SY.fs.updateDoc(chRef(o.id),{status:'over',result:res})}catch(e){}}
  else if(o.status==='waiting'){try{await SY.fs.deleteDoc(chRef(o.id))}catch(e){}}
  chOnlineStop();chForgetRoom();const g=GUEST;chNew('online');
  if(g){CH=null;GUEST=false;PENDING_CHESS=null;return gate()}
  chessPage();
}
function chOnlineSetup(){
  if(!signedUser())return '<p class="mut" style="margin:6px 0 8px">Sign in with Google to play online.</p><button type="button" class="btn" data-a="syncin">Sign in</button>';
  if(FR.rows==null&&!FR.busy)friendsLoad();
  const fr=FR.rows==null?'<p class="mut" style="margin:0">Loading friends…</p>':FR.rows.length?`<div class="ch-friends">${FR.rows.map(r=>`<button class="chip" data-a="fr-challenge" data-uid="${esc(r.uid)}" data-name="${esc(r.name||'Friend')}">♟️ ${esc(r.name||'Friend')}</button>`).join('')}</div>`:'<p class="mut" style="margin:0;font-size:13px">No friends yet.</p>';
  return `<div class="ch-opt"><p>Challenge a friend</p>${fr}<button class="chip" data-a="friends" style="margin-top:8px">👥 Manage friends</button></div>
    <div class="ch-opt"><p>Or anyone with a link</p><button class="btn" data-a="ch-online-link">🔗 Create game link</button><p class="mut" style="font-size:12px;margin:6px 0 0">Works even if they have no account. You play White.</p></div>`;
}
function chOnlineActs(){
  const o=CH.online;if(!o)return '';
  const link=chLink(o.id);
  return o.status==='waiting'?`<div class="ch-linkbox"><span class="mut" style="font-size:12px">Send this link:</span><code>${esc(link)}</code><button class="chip" data-a="ch-copy-link">📋 Copy link</button></div>`:'';
}
function chGuestPage(){
  VIEW='gate';RV=null;applyTheme();
  app.innerHTML=`<div class="gap"></div><section class="zone" style="max-width:480px;margin:0 auto"><p style="margin:0 0 6px;font:700 15px 'Space Grotesk',Inter,sans-serif;color:var(--co)">LockInLah</p><h2 style="font-size:24px;margin-bottom:6px">${PENDING_TCG?"You're invited to a Pokémon card match":"You're invited to play chess"}</h2>
    <p class="mut" style="margin:0 0 14px">Pick a nickname and join. No account needed.${PENDING_TCG?' You get a ready-made deck.':''}</p>
    <label class="lbl" for="chg-name">Nickname</label><div class="row" style="flex-wrap:nowrap;margin-top:6px"><input id="chg-name" class="adm-q" style="margin:0" maxlength="24" value="${esc(CHG.name)}" autocomplete="nickname"><button class="btn" data-a="fr-chess-guest" ${CHG.busy?'disabled':''}>${CHG.busy?'Joining…':'Join game'}</button></div>
    <p class="mut" role="status" style="min-height:1.2em;margin:8px 0 0">${esc(CHG.status)}</p>
    <p class="mut" style="font-size:13px;margin:8px 0 0">Have an account? <button class="kp-leave" data-a="syncin">Sign in with Google</button></p></section>`;
}
async function chGuestJoin(){
  if(CHG.busy||!(PENDING_CHESS||PENDING_TCG))return;
  CHG.name=(document.getElementById('chg-name')?.value||'').trim().replace(/[^A-Za-z0-9 _-]/g,'').slice(0,24);
  if(CHG.name.length<2){CHG.status='Enter a nickname of at least two letters.';return chGuestPage()}
  CHG.busy=true;CHG.status='Connecting…';chGuestPage();
  try{await syncLoad();if(!SY.user){const c=await SY.au.signInAnonymously(SY.auth);SY.user=c.user}}
  catch(e){CHG.busy=false;CHG.status=frOops('Could not connect',e);return chGuestPage()}
  if(PENDING_TCG){
    const id=PENDING_TCG;GUEST=true;PENDING_TCG=null;
    try{await window.tcgOnlineJoin(id,CHG.name);CHG.status=''}
    catch(e){GUEST=false;PENDING_TCG=id;CHG.status=e.message||'Could not join.';VIEW='gate'}
    CHG.busy=false;if(PENDING_TCG)chGuestPage();return;
  }
  GUEST=true;const id=PENDING_CHESS;
  await chOnlineJoin(id,CHG.name);
  if(CH?.online){PENDING_CHESS=null;CHG.busy=false}
}
/* Games hub: add new games to GAMES and they show up here */
