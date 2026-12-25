/* ----- Karaoke: recognize pitch locally and score notes in the selected song. ----- */
const KK={lv:'normal',run:null,msg:'',result:null,starting:false,
  q:'',sample:null,readyOnly:false,readyScan:null,chartLoad:null,chartMessage:'',results:null,anime:null,season:0,searching:false,track:null,prep:null,lyr:null,lyrBusy:false,lyrOff:0,ttl:'',art:'',paste:'',
  trOn:ls.get('amlq-kk-tr',true)!==false,tr:null,trBusy:false,fsize:Number(ls.get('amlq-kk-fsize',1))||1,wu:null};
const KK_WU_NOTES=[60,62,64,65,67,65,64,62,60];
function kkStopWarmup(){
  if(!KK.wu)return;
  clearInterval(KK.wu.iv);
  try{KK.wu.ctx?.close()}catch{}
  KK.wu=null;
  kkRefresh();
}
function kkStartWarmup(){
  if(KK.wu){kkStopWarmup();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  const ctx=new AC();ctx.resume().catch(()=>{});
  const playNote=idx=>{
    const m=KK_WU_NOTES[idx];if(!m)return;
    const f=440*Math.pow(2,(m-69)/12),t=ctx.currentTime;
    const o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain();
    o.type='sine';o2.type='triangle';o.frequency.value=f;o2.frequency.value=f*2;
    g.gain.setValueAtTime(0.001,t);g.gain.linearRampToValueAtTime(0.18,t+0.05);g.gain.exponentialRampToValueAtTime(0.001,t+0.88);
    o.connect(g);o2.connect(g);g.connect(ctx.destination);
    o.start(t);o2.start(t);o.stop(t+0.92);o2.stop(t+0.92);
  };
  KK.wu={ctx,step:0,iv:null};
  playNote(0);kkRefresh();
  KK.wu.iv=setInterval(()=>{
    if(!KK.wu||VIEW!=='arcade'||ARC.game!=='karaoke'){kkStopWarmup();return}
    KK.wu.step=(KK.wu.step+1)%KK_WU_NOTES.length;
    playNote(KK.wu.step);
    document.querySelectorAll('.kk-warmup-notes span').forEach((el,i)=>el.classList.toggle('now',i===KK.wu.step));
  },950);
}
const KK_LV={easy:{label:'Easy',tol:100},normal:{label:'Normal',tol:60},hard:{label:'Hard',tol:35}};
const kkRefresh=()=>{if(VIEW==='arcade'&&ARC.game==='karaoke'&&!KK.run)arcPage()};
const kkBestKey=()=>'karaoke:song:'+(KK.track?.key||'')+':'+KK.lv;
