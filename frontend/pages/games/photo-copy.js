/* the last photo strip's picture link: released when the next one is made */
let PHG_URL='';
/* ---------- Photo Booth: a friend scans a QR code and gets the picture ----------
   The picture goes straight from this device to the friend's (WebRTC). The pairing uses the same short-lived rooms as Phone Mic, so nothing is uploaded or kept. */
const PHC={attempt:0,pc:null,unsub:null,ref:null,timer:0},PHC_GET={attempt:0,pc:null,unsub:null,ref:null,timer:0};
function photoCopyStop(s=PHC){s.attempt++;clearTimeout(s.timer);s.unsub?.();s.pc?.close();if(s.ref)SY.fs?.deleteDoc(s.ref).catch(()=>{});Object.assign(s,{pc:null,unsub:null,ref:null})}
/* show(state,data): 'wait' while the code is made, 'code' with its QR picture, 'sending', 'sent', 'signin' or 'error' */
async function photoCopyStart(getFile,show){
  photoCopyStop();const mine=PHC.attempt,active=()=>PHC.attempt===mine,again=()=>{if(active())void photoCopyStart(getFile,show)};
  const fail=text=>{if(!active())return;photoCopyStop();show('error',text)};
  show('wait');
  try{
    await syncLoad();await SY.auth?.authStateReady?.();if(!active())return;
    if(!liveAccess()||SY.user.isAnonymous){show('signin');return}
    const code=liveCode(),ref=SY.fs.doc(SY.db,'micRooms',code),url=LIVE_SITE+'?photo='+code;
    await SY.fs.setDoc(ref,{host:SY.user.uid,phone:null,expiresAt:SY.fs.Timestamp.fromMillis(Date.now()+14*60000),hostIce:[],phoneIce:[]});
    if(!active()){SY.fs.deleteDoc(ref).catch(()=>{});return}
    PHC.ref=ref;PHC.timer=setTimeout(again,13*60000);
    const peer=kmPeer(ref,'host',PHC),pc=peer.pc;
    pc.ondatachannel=e=>{
      const line=e.channel;line.binaryType='arraybuffer';line.bufferedAmountLowThreshold=256*1024;
      const send=async()=>{
        const file=await getFile(),data=await file.arrayBuffer();if(!active())return;
        show('sending');line.send(JSON.stringify({size:data.byteLength,type:file.type,name:file.name}));
        for(let at=0;at<data.byteLength;at+=16384){
          if(line.bufferedAmount>1024*1024)await new Promise(r=>line.addEventListener('bufferedamountlow',r,{once:true}));
          if(!active()||line.readyState!=='open')return;
          line.send(data.slice(at,at+16384));
        }
      };
      line.onmessage=m=>{if(m.data==='got'&&active()){clearTimeout(PHC.timer);show('sent');PHC.timer=setTimeout(again,2500)}};
      if(line.readyState==='open')void send();else line.onopen=()=>void send();
    };
    pc.onconnectionstatechange=()=>{if(active()&&pc.connectionState==='failed')fail('The two devices could not reach each other. Put both on the same Wi-Fi and try again, or use Share.')};
    kmWatch(ref,peer,async data=>{
      if(data.offer&&!pc.remoteDescription){
        show('sending');clearTimeout(PHC.timer);PHC.timer=setTimeout(()=>fail('Your friend’s device did not answer. Try a new code, or use Share.'),40000);
        await pc.setRemoteDescription(data.offer);await pc.setLocalDescription(await pc.createAnswer());if(!active())return;
        await SY.fs.updateDoc(ref,{answer:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}});peer.publish();
      }
      await peer.addRemote(data.phoneIce||[]);
    },()=>fail('The code ended. Try a new code.'),PHC);
    let qr='';try{if(!QRLIB)QRLIB=(await import('https://cdn.jsdelivr.net/npm/qrcode@1.5.4/+esm')).default;qr=await QRLIB.toString(url,{type:'svg',margin:1,errorCorrectionLevel:'M',color:{dark:'#000000',light:'#ffffff'}})}catch{}
    if(active()&&!pc.remoteDescription)show('code',{qr,url});
  }catch{fail('Could not make a code. Check your internet, or use Share.')}
}
window.photoCopyStart=photoCopyStart; // async functions inside the page script are not shared by themselves
/* the page a friend sees after scanning */
async function photoGetPage(code){
  VIEW='mic-remote';photoCopyStop(PHC_GET);const mine=PHC_GET.attempt,active=()=>PHC_GET.attempt===mine;
  app.innerHTML=`<section class="card phg"><h2>Photo Booth</h2><p id="phg-say" role="status">Getting your picture…</p><div id="phg-pic"></div><div class="bo-go" id="phg-go"></div></section>`;
  const say=t=>{const e=document.getElementById('phg-say');if(e)e.textContent=t},go=document.getElementById('phg-go'),open=`<a class="btn alt" href="${esc(LIVE_SITE)}">Open LockInLah</a>`;
  const fail=t=>{if(!active())return;photoCopyStop(PHC_GET);say(t);go.innerHTML=open};
  PHC_GET.timer=setTimeout(()=>fail('This is taking too long. Put both devices on the same Wi-Fi, then scan a new code.'),45000);
  try{
    await syncLoad();await SY.auth?.authStateReady?.();if(!active())return;
    const fs=SY.fs,user=SY.auth.currentUser||(await SY.au.signInAnonymously(SY.auth)).user,ref=fs.doc(SY.db,'micRooms',code),room=(await fs.getDoc(ref)).data();if(!active())return;
    if(!room||room.phone||room.relay){fail('This code was used or has ended. Ask your friend for a new one.');return}
    const peer=kmPeer(ref,'phone',PHC_GET),pc=peer.pc,line=pc.createDataChannel('photo');line.binaryType='arraybuffer';let head=null,got=0;const parts=[];
    line.onmessage=m=>{
      if(!active())return;if(typeof m.data==='string'){head=JSON.parse(m.data);return}if(!head)return;
      parts.push(m.data);got+=m.data.byteLength;say(`Getting your picture… ${Math.min(99,Math.floor(got/head.size*100))}%`);if(got<head.size)return;
      clearTimeout(PHC_GET.timer);line.send('got');
      const type=head.type==='image/png'?'image/png':'image/jpeg',file=new File(parts,type==='image/png'?'photo-booth.png':'photo-booth.jpg',{type}),url=(PHG_URL&&URL.revokeObjectURL(PHG_URL),PHG_URL=URL.createObjectURL(file));
      let share=false;try{share=!!navigator.canShare?.({files:[file]})}catch{}
      document.getElementById('phg-pic').innerHTML=`<img src="${url}" alt="Your photo booth picture">`;say('Here is your copy. Save it before you close this page.');
      go.innerHTML=`<a class="btn" href="${url}" download="${file.name}">Save picture</a>${share?'<button type="button" class="btn alt" id="phg-share">Share</button>':''}${open}`;
      document.getElementById('phg-share')?.addEventListener('click',()=>navigator.share({files:[file]}).catch(()=>{}));
      setTimeout(()=>{if(active())photoCopyStop(PHC_GET)},1500);
    };
    pc.onconnectionstatechange=()=>{if(active()&&pc.connectionState==='failed'&&!(head&&got>=head.size))fail('The two devices could not reach each other. Put both on the same Wi-Fi, then scan a new code.')};
    await pc.setLocalDescription(await pc.createOffer());
    await fs.runTransaction(SY.db,async tx=>{const now=(await tx.get(ref)).data();if(!now||now.phone)throw Error('used');tx.update(ref,{phone:user.uid,offer:{type:pc.localDescription.type,sdp:pc.localDescription.sdp}})});
    PHC_GET.ref=ref;peer.publish();
    kmWatch(ref,peer,async data=>{if(data.answer&&!pc.remoteDescription)await pc.setRemoteDescription(data.answer);await peer.addRemote(data.hostIce||[])},()=>{if(!(head&&got>=head.size))fail('The code ended. Ask your friend for a new one.')},PHC_GET);
  }catch{fail('Could not get the picture. Check your internet, then ask your friend for a new code.')}
}
