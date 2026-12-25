/* ----- dates typed in any common format: "23/11", "23 Nov 2026", "Nov 23", "next fri", "in 3 days", "week 6 sun" (day first, like in Singapore) ----- */
const OV_MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],OV_WD=['sun','mon','tue','wed','thu','fri','sat'];
const OV_MONTH_NAMES=['january','february','march','april','may','june','july','august','september','october','november','december'];
const ovMonthNumber=s=>OV_MONTH_NAMES.includes(s)||OV_MON.includes(s)||s==='sept'?OV_MON.indexOf(s.slice(0,3))+1:0;
const ovIso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function ovValidDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  return !!ovMk(...value.split('-').map(Number));
}
const ovW1=()=>{const v=ls.get('amlq-sem-w1','');return ovValidDate(v)?v:''};
function ovMk(y,m,d){if(y<2000||y>2099)return null;const x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d?x:null}
let OV_NEAR=null; /* while reading a PDF: dates without a year are put next to this date (the semester) */
function ovYear(m,d){const t=OV_NEAR?ovDay(OV_NEAR):new Date();t.setHours(0,0,0,0);const lo=OV_NEAR?200:60;let x=ovMk(t.getFullYear(),m,d);if(x&&x<new Date(t-lo*864e5))x=ovMk(t.getFullYear()+1,m,d);if(OV_NEAR&&x&&x>new Date(+t+200*864e5))x=ovMk(t.getFullYear()-1,m,d);return x}
function ovWeekDate(n,day,w1=ovW1()){if(!w1||!(n>=1&&n<=60))return null;const x=ovDay(w1);x.setDate(x.getDate()+7*(n-1)+(day>=0?(day+6)%7:0));return x}
function ovParseDate(raw,w1=ovW1()){
  let s=String(raw||'').toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g,'$1').replace(/[,]/g,' ').replace(/\s+/g,' ').trim();if(!s)return '';
  const t=new Date();t.setHours(0,0,0,0);const add=n=>{const x=new Date(t);x.setDate(x.getDate()+n);return x};
  const wd=w=>OV_WD.indexOf(String(w).slice(0,3));
  let m,x=null;
  if(/^(today|tdy)$/.test(s))x=t;
  else if(/^(tomorrow|tmr|tmrw|tml)$/.test(s))x=add(1);
  else if(/^yesterday$/.test(s))x=add(-1);
  else if(m=s.match(/^in (\d{1,3}) (day|week|month)s?$/)){
    if(m[2]==='month'){
      x=new Date(t.getFullYear(),t.getMonth()+ +m[1],1);
      const last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();
      x.setDate(Math.min(t.getDate(),last));
    }else x=add(+m[1]*(m[2]==='week'?7:1));
  }
  else if(m=s.match(/^(?:(next|this) )?(sun|mon|tue|wed|thu|fri|sat)[a-z]*$/)){let d=(wd(m[2])-t.getDay()+7)%7;if(m[1]==='next'&&d===0)d=7;x=add(d)}
  else if(m=s.match(/^(?:week|wk|w) ?(\d{1,2})(?: (sun|mon|tue|wed|thu|fri|sat)[a-z]*)?$/)||(m=s.match(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]* (?:of )?(?:week|wk|w) ?(\d{1,2})$/))&&(m=[m[0],m[2],m[1]]))x=ovWeekDate(+m[1],m[2]?wd(m[2]):-1,w1);
  else{
    s=s.replace(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?\b/g,' ').replace(/\s+/g,' ').trim();
    const yy=v=>v==null?null:+v<100?2000+ +v:+v;
    if(m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))x=ovMk(+m[1],+m[2],+m[3]);
    else if(m=s.match(/^(\d{1,2})[-/.](\d{1,2})(?:[-/.](\d{2}|\d{4}))?$/))x=m[3]?ovMk(yy(m[3]),+m[2],+m[1]):ovYear(+m[2],+m[1]);
    else if(m=s.match(/^(\d{1,2})[ -]?([a-z]{3,9})\.?(?:[ -]?(\d{2}|\d{4}))?$/)){const mo=ovMonthNumber(m[2]);if(mo)x=m[3]?ovMk(yy(m[3]),mo,+m[1]):ovYear(mo,+m[1])}
    else if(m=s.match(/^([a-z]{3,9})\.? (\d{1,2})(?: (\d{4}))?$/)){const mo=ovMonthNumber(m[1]);if(mo)x=m[3]?ovMk(+m[3],mo,+m[2]):ovYear(mo,+m[2])}
  }
  return x&&x.getFullYear()>=2000&&x.getFullYear()<=2099?ovIso(x):'';
}
