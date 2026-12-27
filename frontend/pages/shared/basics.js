/* ---------- Projects: built-in AML project + your own uploaded projects ---------- */
const lsr=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const PKEY='amlq-projects',AKEY='amlq-active';
const PROJS=lsr(PKEY,[]);
const AMLK='amlq-aml',AMLOFF='amlq-aml-off';
/* the built-in AML Test 2 quiz shows only for accounts that already used it (on the website); new users start empty */
let AMLON=lsr(AMLK,false)||(!/github\.io$/.test(location.hostname)&&!/noaml/.test(location.search));
/* labs taken out of the AML quiz: concepts, RL tutorial, wine extra */
{const HIDE=new Set(['C1','C2','RL','P7x']);LABS.splice(0,LABS.length,...LABS.filter(l=>!HIDE.has(l[0])));B.splice(0,B.length,...B.filter(q=>!HIDE.has(q.l)))}
/* the built-in project can be renamed (and its topics), kept as small overrides instead of a copy */
const AMLNK='amlq-aml-name',AMLTK='amlq-aml-topics';
const AML_NAME=()=>{try{return String(lsr(AMLNK,'')||'').trim().slice(0,60)||'AML Test 2'}catch(e){return 'AML Test 2'}};
{const t=lsr(AMLTK,{});if(t&&typeof t==='object')LABS.forEach(l=>{if(typeof t[l[0]]==='string'&&t[l[0]].trim())l[1]=t[l[0]].trim().slice(0,80)})}
const AML_LABS=LABS.slice(),AML_B=B.slice();
let PROJ,EMPTY,LN,PNAME,COURSE,TOPICS,KEY,UNIT;
function loadProject(id){
  PROJ=PROJS.find(p=>p.id===id)||(AMLON?null:PROJS[0]||null);
  EMPTY=!PROJ&&!AMLON;
  PNAME=PROJ?.name||(EMPTY?'Revision':AML_NAME());
  COURSE=PROJ?'polytechnic student revising "'+PROJ.name+'"':'polytechnic Applied Machine Learning test (NYP)';
  TOPICS=PROJ?'the uploaded course material':'Python/NumPy/pandas, plotting, statistics, data cleaning and preprocessing, linear and logistic regression, classification metrics, Q-learning';
  KEY=PROJ?'amlq-p-'+PROJ.id:EMPTY?'amlq-empty':'amlq-lab-v1';
}
loadProject(lsr(AKEY,'aml'));
const CTXRULE=' FULL CONTEXT RULE: every question must be answerable from what it shows, without the source. If it uses a variable, DataFrame, array, list, file or earlier output (e.g. df, a2, X_train, y_scores, a confusion matrix), put the code that creates it in "c", copied exactly from the source, plus the printed output the student needs as # comment lines (for a table, a few rows; keep each line under about 40 characters, cut long tables with "# ..."). Never write "Same data" or "the lab\'s X" without showing X again.';
const STYLE='The users are polytechnic students. Keep every fact, formula, number and piece of code exactly as the source material gives it, but explain in simple, everyday words a polytechnic student understands: short sentences, no unexplained jargon (if a technical term is needed, explain it in a few plain words the first time), and a small concrete example where it helps.';
const APP_TITLE=document.title;

const MODE_KEYS={test2:'amlq-lab-v1:test2',code:'amlq-lab-v1:code',sprint:'amlq-lab-v1:sprint'};
const MODE_NAMES={test2:'Test 2 practice',code:'Code practice',sprint:'Quiz Sprint'};
const SPRINT_BEST='amlq-sprint-best';
const TIMER_KEY='amlq-seconds-per-question';
const quizTimerKey=()=>separateQuiz?quizKey()+':timer':TIMER_KEY;
const quizSeconds=()=>{const seconds=ls.get(quizTimerKey(),0);return Number.isInteger(seconds)&&seconds>=5&&seconds<=600?seconds:0};
const USER_PROFILE='amlq-user-profile';
const NEXT_ICON='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="vertical-align:-3px;margin-left:6px"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CODE_QUESTIONS=['1a24','1b16','3-21','4-24','5-26','6-21'];
/* these SAQs are answered with code and checked against the lab solution, in any quiz */
const isCodeQ=q=>!!q&&(S?.mode==='code'||(!PROJ&&CODE_QUESTIONS.includes(q.id)));
const ls={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
/* Settings → Features: turn AI, Games and Obsidian notes on or off (saved on this device, applied after a reload) */
const FEATS='lil-features';
const FEAT=Object.assign({ai:true,games:true,manga:true,obsidian:true,story:true,areas:true},(o=>o&&typeof o==='object'?o:{})(ls.get(FEATS,{})));
/* AI Story was off for everybody before v481 and an old save still says so: switch it on once, then the student's own choice stays */
if(!ls.get('lil-story-shown',false)){ls.set('lil-story-shown',true);if(!FEAT.story){FEAT.story=true;ls.set(FEATS,FEAT)}}
document.documentElement.classList.toggle('no-ai',!FEAT.ai);
document.documentElement.classList.toggle('no-games',!FEAT.games);
document.documentElement.classList.toggle('no-manga',!FEAT.manga);
document.documentElement.classList.toggle('no-obs',!FEAT.obsidian);
const featOffHTML=(name)=>`<section class="zone feat-off"><h2>${esc(name)} is turned off</h2><p class="mut">Turn it back on in Settings → Features.</p><button class="btn" data-a="feat-settings">Open Features</button></section>`;
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a],[data-page],[data-fm]');if(!b)return;
  const a=b.dataset.a||'',pg=b.dataset.page||'',fm=b.dataset.fm||'';
  const blocked=(!FEAT.games&&(['games','sprint','live-game','live-anime','leaderboard','fr-challenge','fr-chess-guest'].includes(a)||pg==='games'))
    ||(!FEAT.manga&&a==='manga')
    ||(!FEAT.obsidian&&a==='obs-open')||(!FEAT.ai&&(fm==='ai'||a==='quiz-gen'||a==='ai-settings'));
  if(blocked){e.preventDefault();e.stopImmediatePropagation()}
},true);
/* simple line icons (stroke follows the text colour) used instead of emoji */
const ICONS={
  list:'<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>',
  brain:'<path d="M12 5.500a3 3 0 0 0-5.800-1A3.200 3.200 0 0 0 4 9.500a3.500 3.500 0 0 0 .5 6A3.300 3.300 0 0 0 8 20a3 3 0 0 0 4-2.500zM12 5.500a3 3 0 0 1 5.800-1A3.200 3.200 0 0 1 20 9.500a3.500 3.500 0 0 1-.5 6A3.300 3.300 0 0 1 16 20a3 3 0 0 1-4-2.500M8 9.500c0 1.200.8 2 2 2M16 13.500c0-1.200-.8-2-2-2"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  chess:'<path d="M5 19h14M6 16l-1.5-8L9 11l3-6 3 6 4.5-3L18 16H6z"/>',
  hash:'<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>',
  shuffle:'<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
  check:'<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  note:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  map:'<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/>',
  file:'<path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/>',
  film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/>',
  radio:'<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
  trophy:'<path d="M8 21h8M12 16v5M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  shuffle:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  tv:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="m17 2-5 5-5-5"/>',
  cards:'<rect x="8" y="3" width="12" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9"/>',
  pawn:'<circle cx="12" cy="6" r="3"/><path d="M10 9.5 8.5 17h7L14 9.5M6 21h12M7.5 17h9l.5 4h-10z"/>',
  book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  play:'<path d="M7 4.5v15l12-7.5z"/>',
  resume:'<path d="M4 5v14l9-7zM16 5v14M20 5v14"/>',
  gear:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  update:'<path d="M12 3v11"/><path d="m7.5 9.5 4.5 4.5 4.5-4.5"/><path d="M4 15v3a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-3"/>',
  puzzle:'<path d="M19.44 7.85c-.05.32.06.65.29.88l1.57 1.57a2.4 2.4 0 0 1 0 3.4l-1.61 1.62a.98.98 0 0 1-.84.27c-.47-.07-.8-.48-.97-.92a2.5 2.5 0 1 0-3.21 3.21c.44.17.85.5.92.97a.98.98 0 0 1-.27.84l-1.61 1.61a2.4 2.4 0 0 1-3.41 0l-1.57-1.57a1.03 1.03 0 0 0-.87-.29c-.5.08-.84.5-1.02.97a2.5 2.5 0 1 1-3.24-3.24c.47-.18.9-.52.97-1.02a1.03 1.03 0 0 0-.29-.87l-1.57-1.57a2.4 2.4 0 0 1 0-3.41l1.53-1.53c.24-.24.58-.35.92-.3.51.08.88.53 1.07 1.01a2.5 2.5 0 1 0 3.26-3.26c-.48-.2-.93-.56-1.01-1.07-.05-.34.06-.68.3-.92l1.53-1.53a2.4 2.4 0 0 1 3.4 0l1.57 1.57c.23.23.56.34.88.29.49-.07.84-.5 1.02-.97a2.5 2.5 0 1 1 3.24 3.24c-.47.18-.9.53-.97 1.02z"/>',gamepad:'<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r="1" fill="currentColor"/><circle cx="18" cy="13.5" r="1" fill="currentColor"/>',
  home:'<path d="M4 11.5 12 5l8 6.5M6 10v9h12v-9"/>',clipboard:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>',
  bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
  eyeoff:'<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a15 15 0 0 1-3 3.6M6.6 6.6C4.3 8.1 3 12 3 12s4 6 9 6a8.6 8.6 0 0 0 4.4-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  zap:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  sparkles:'<path d="M12 3a6 6 0 0 1 6 6v5a6 6 0 0 1-12 0V9a6 6 0 0 1 6-6z"/><path d="M9 10l2-2M9 14l5-5"/><path d="M4 20h16"/>',
  mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-3 0h6"/>',
  camera:'<path d="M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  reset:'<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  pencil:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2.2.6 3.5 2.4 3.5 5.2"/>',
  gear:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  folder:'<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
  hourglass:'<path d="M6 2h12M6 22h12M7 2c0 5 5 6 5 10S7 17 7 22M17 2c0 5-5 6-5 10s5 5 5 10"/>',
  clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',clip:'<path d="m20.5 11.5-8.3 8.3a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  code:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
  link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  share:'<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z"/>',
  bot:'<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13v1M15 13v1M2 13v3M22 13v3"/>',
  flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  obsidian:'<polygon points="12.6,2 6.8,6.2 5,13.6 10.6,21.6 17.6,20.2 19.6,13.4 16.4,6.4" fill="#7c3aed" stroke="none"/><polygon points="12.6,2 6.8,6.2 10.8,14.2 13.6,9.2" fill="#ddd6fe" stroke="none"/><polygon points="12.6,2 13.6,9.2 16.4,6.4 19.6,13.4 15.8,15.6 10.8,14.2" fill="#a78bfa" stroke="none"/><polygon points="6.8,6.2 5,13.6 10.6,21.6 10.8,14.2" fill="#5b21b6" stroke="none"/><polygon points="10.8,14.2 15.8,15.6 17.6,20.2 10.6,21.6" fill="#6d28d9" stroke="none"/>',
  volume:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  mute:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
  belloff:'<path d="M6 9a6 6 0 0 1 9.5-4.9M18 9c0 5 2 6 2 7H8M10 20a2 2 0 0 0 4 0M3 3l18 18"/>',
  pin:'<path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/>',
  key:'<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8L20 3M16 7l3 3"/>',
  flame:'<path d="M12 3c1 4 6 5.500 6 11a6 6 0 0 1-12 0c0-2.500 1.500-4 2.500-5.500.5 1.500 1 2.500 2 3C11 9 10.500 6 12 3z"/>',
  bug:'<rect x="7.500" y="8" width="9" height="12" rx="4.500"/><path d="M9 8a3 3 0 0 1 6 0M3 13h4.500M16.500 13H21M4 7l3.500 3M20 7l-3.500 3M4 20l3.500-3M20 20l-3.500-3M12 12v8"/>',
  headphones:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.500"/><rect x="17" y="14" width="4" height="6" rx="1.500"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
  sort:'<path d="M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>',
  chat:'<path d="M4 5h16v11H9l-5 4z"/>',
  phone:'<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  palette:'<path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-1.2-1-1.4-1-2.5 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4c0-4.6-4-8.3-9-8.3z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7" r="1" fill="currentColor"/><circle cx="15" cy="7" r="1" fill="currentColor"/>',
  check:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',
  inbox:'<path d="M12 3v11M7 9l5 5 5-5"/><path d="M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  shield:'<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/>',
  dot:'<circle cx="12" cy="12" r="5" fill="#3fb950" stroke="none"/>',
  wave:'<path d="M7 11V6a1.5 1.5 0 0 1 3 0v5M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7c-2.5 0-4-1-5.5-2.8L4 14.5a1.6 1.6 0 0 1 2.4-2l.6.7"/>',
  chevl:'<path d="m15 6-6 6 6 6"/>',
  chevr:'<path d="m9 6 6 6-6 6"/>',
  bell:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>'
};
const ic=n=>ICONS[n]?`<svg class="svi" viewBox="0 0 24 24" width="1.15em" height="1.15em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`:'';
const THEME_KEY='amlq-theme';
const THEME_MODE='amlq-theme-mode';
const THEME_CUSTOM_KEY='amlq-custom-theme';
const THEMES={system:['Classic blue','#eef2ff','#1240e0','#0a0d18','#98afff'],white:['White','#fff','#224eaa','#15171a','#b6cdf9'],grey:['Grey','#eef1f4','#364c63','#171d24','#b6cde7'],brown:['Brown','#fbf3e7','#81502f','#201711','#eab584'],purple:['Purple','#f9f5ff','#6740aa','#181225','#d7b9ff'],orange:['Orange','#fff7ed','#a34419','#21150f','#ffb281'],teal:['Teal','#f0faf8','#096a5c','#10201f','#79dfcc'],rose:['Rose','#fff4f7','#9b345c','#22131c','#f5a9c7'],forest:['Forest','#f3f8ec','#306643','#131e16','#9ee2a7'],indigo:['Indigo','#f3f4ff','#484ba7','#131628','#b0b9ff'],sand:['Sand','#faf7ed','#755c20','#1d1b13','#edcf82'],dark:['Midnight','#edf2ff','#234b9b','#090f1e','#9fb7ff']};
const THEME_MODES=['system','light','dark'];
const THEME_PICKS=[['system','Blue'],['purple','Purple'],['rose','Pink'],['orange','Orange'],['forest','Green'],['teal','Teal'],['grey','Slate']];
const themeHexValid=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v);
function getCustomTheme(){
  const raw=ls.get(THEME_CUSTOM_KEY,null)||{};
  return {
    accent:themeHexValid(raw.accent)?raw.accent:'#7c9cff',
    bg:themeHexValid(raw.bg)?raw.bg:'#0f1320',
    text:themeHexValid(raw.text)?raw.text:''
  };
}
function hexLum(hex){
  const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  const f=c=>c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4);
  return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);
}
const autoInkForBg=bg=>hexLum(bg)>0.22?'#111522':'#f2f5ff';
function applyTheme(){
  const theme=ls.get(THEME_KEY,'system');
  const mode=ls.get(THEME_MODE,theme==='dark'?'dark':theme==='system'?'system':'light');
  const root=document.documentElement;
  if(NEW_DESIGN)return ndApplyLook(root);
  const isCustom=theme==='custom';
  root.dataset.theme=isCustom?'custom':(Object.hasOwn(THEMES,theme)?theme:'system');
  root.dataset.themeMode=THEME_MODES.includes(mode)?mode:'system';
  const vars=['--co','--coi','--bg','--zone','--line','--ink','--mut','color-scheme'];
  if(!isCustom){vars.forEach(k=>root.style.removeProperty(k));return}
  const c=getCustomTheme();
  const bgLum=hexLum(c.bg),isLightBg=bgLum>0.22;
  const ink=c.text||autoInkForBg(c.bg);
  const zone=bgLum>0.85?`color-mix(in srgb,${c.bg} 92%,#000000)`:isLightBg?`color-mix(in srgb,${c.bg} 84%,#ffffff)`:`color-mix(in srgb,${c.bg} 86%,#ffffff)`;
  const line=isLightBg?`color-mix(in srgb,${c.bg} 74%,#000000)`:`color-mix(in srgb,${c.bg} 76%,#ffffff)`;
  root.style.setProperty('color-scheme',isLightBg?'light':'dark');
  root.style.setProperty('--co',c.accent);
  root.style.setProperty('--coi',hexLum(c.accent)>0.42?'#0b0f19':'#ffffff');
  root.style.setProperty('--bg',c.bg);
  root.style.setProperty('--zone',zone);
  root.style.setProperty('--line',line);
  root.style.setProperty('--ink',ink);
  root.style.setProperty('--mut',`color-mix(in srgb,${ink} 68%,${c.bg})`);
}
const MOB_DEF_NAV=NEW_DESIGN?['overview','home','note','games','profile']:['overview','fun','noema','profile'];
let MOB_DRAFT=null,MOB_SAVED_MSG='';
function mobSavedState(){
  const cur=ls.get('amlq-mobile-nav',null);
  return {
    deskSp:startPref(),
    mobSp:ls.get('amlq-mobile-start-page','')||'',
    nav:Array.isArray(cur)&&cur.length?cur.slice():MOB_DEF_NAV.slice()
  };
}
function mobGetDraft(){if(!MOB_DRAFT)MOB_DRAFT=mobSavedState();return MOB_DRAFT}
function mobIsDirty(d,s){return d.deskSp!==s.deskSp||d.mobSp!==s.mobSp||d.nav.join(',')!==s.nav.join(',')}
function mobIsDefault(d){return d.deskSp===(NEW_DESIGN?'start':'overview')&&!d.mobSp&&d.nav.join(',')===MOB_DEF_NAV.join(',')}
let MEDIA_VIEWER=false;
const canMediaAdmin=()=>(typeof ISADMIN!=='undefined'&&!!ISADMIN)||MEDIA_VIEWER;
const MOB_FIRST=NEW_DESIGN?['overview','Overview','home']:['overview','Project','folder'];
const MOB_START_OPTS=()=>[...(areasOn()?[['start','Home','home']]:[]),MOB_FIRST,['home','Quiz','book'],['tracker','Tracker','clipboard'],['timetable','Timetable','calendar'],['note',NEW_DESIGN?'Notes':'Note','file'],...(FEAT.games?[['games','Games','gamepad']]:[]),...(canMediaAdmin()&&FEAT.games&&FEAT.manga?[['manga','Manga','book']]:[]),...(canMediaAdmin()&&FEAT.games?[['anime-watch','Anime','tv']]:[]),['profile','Profile','user']];
const MOB_NAV_POOL=[MOB_FIRST,['home','Quiz','book'],['tracker','Tracker','clipboard'],['timetable','Timetable','calendar'],['note',NEW_DESIGN?'Notes':'Note','file'],['fun','Fun','star'],['games','Games','gamepad'],['manga','Manga','book'],['anime-watch','Anime','tv'],['karaoke','K Sing','music'],['rhythm','Rhythm','zap'],['profile','Profile','user']];
function appearance(){
  const {theme,themeMode}=document.documentElement.dataset;
  const startOpts=MOB_START_OPTS();
  const saved=mobSavedState(),draft=mobGetDraft();
  const deskSp=draft.deskSp,mobSp=draft.mobSp,mobNavList=draft.nav;
  const dirty=mobIsDirty(draft,saved),isDef=mobIsDefault(draft);
  const effMobSp=mobSp||deskSp;
  const effMeta=startOpts.find(x=>x[0]===effMobSp)||MOB_FIRST;
  const deskMeta=startOpts.find(x=>x[0]===deskSp)||MOB_FIRST;
  const mobMeta=mobSp?(startOpts.find(x=>x[0]===mobSp)||MOB_FIRST):['','Same as desktop','link'];
  const mobNavPool=MOB_NAV_POOL;
  const midIdx=mobNavList.length>=3&&mobNavList.length%2===1?(mobNavList.length-1)>>1:-1;
  const prevBar=mobNavList.map((k,i)=>{
    const m=mobNavPool.find(x=>x[0]===k)||[k,k,'star'];
    const isCtr=i===midIdx,isOn=!isCtr&&k===effMobSp;
    return `<span class="mob-prev-tab${isCtr?' ctr':''}${isOn?' on':''}" title="${esc(m[1])}"><span class="ic">${ic(m[2])}</span></span>`;
  }).join('');
  const liveBody=effMobSp==='games'
    ?`<div class="mob-prev-sk"><div class="mob-prev-card" style="--mc:#f472b6"><span class="mp-dot">★</span><b>Anime</b><small>Quiz & Music</small></div><div class="mob-prev-card" style="--mc:#a78bfa"><span class="mp-dot">♟</span><b>Chess</b><small>Solo / Online</small></div></div><div class="mob-prev-card" style="--mc:#34d399"><b>Puzzles</b><small>Sudoku, Mines & Block Drop</small></div>`
    :effMobSp==='manga'||effMobSp==='anime-watch'
    ?`<div class="mob-prev-posters"><i style="--mc:#38bdf8"></i><i style="--mc:#a78bfa"></i><i style="--mc:#f472b6"></i><i style="--mc:#fbbf24"></i><i style="--mc:#34d399"></i><i style="--mc:#fb7185"></i></div>`
    :effMobSp==='home'
    ?`<div class="mob-prev-card"><b>Labs & Topics</b><small>Select labs to practise</small><div class="mob-prev-btn">Start Quiz</div></div><div class="mob-prev-sk"><div class="mob-prev-card"><b>0%</b><small>Tried</small></div><div class="mob-prev-card"><b>Ready</b><small>Flashcards</small></div></div>`
    :effMobSp==='tracker'
    ?`<div class="mob-prev-card"><b>To-do & Progress</b><small>✓ Setup done · 2 left</small></div><div class="mob-prev-card"><b>Timeline</b><small>Upcoming deadlines</small></div>`
    :effMobSp==='profile'
    ?`<div class="mob-prev-card"><b>Your Profile</b><small>Coins · Stats · Friends</small></div><div class="mob-prev-sk"><div class="mob-prev-card"><b>Friends</b></div><div class="mob-prev-card"><b>Help</b></div></div>`
    :`<div class="mob-prev-sk"><div class="mob-prev-card" style="--mc:#a78bfa"><b>0%</b><small>Quiz tried</small></div><div class="mob-prev-card" style="--mc:#34d399"><b>To-do</b><small>Up to date</small></div></div><div class="mob-prev-card"><b>Quiz</b><small>Continue studying</small><div class="mob-prev-btn">Open Quiz</div></div>`;
  const availMob=mobNavPool.filter(([k])=>!mobNavList.includes(k));
  const statusHtml=dirty?`<span class="mob-status dirty">Unsaved changes</span>`:MOB_SAVED_MSG?`<span class="mob-status ok">${esc(MOB_SAVED_MSG)}</span>`:'';
  MOB_SAVED_MSG='';
  const ct=getCustomTheme();
  return `<div class="gap"></div><section class="zone"><h3>Start page & Mobile</h3><div class="mob-set-grid" style="margin-top:12px"><div><div class="mob-form-col"><div class="mob-field"><label>Desktop start page</label><button type="button" id="set-desk-sp" class="mob-pick-btn" data-a="mob-pick-desk"><span class="mp-l">${ic(deskMeta[2])}<span>${esc(deskMeta[1])}</span></span>${ic('search').replace('class="svi"','class="svi mp-s"')}</button></div><div class="mob-field"><label>Mobile homepage</label><button type="button" id="set-mob-sp" class="mob-pick-btn" data-a="mob-pick-mob"><span class="mp-l">${ic(mobMeta[2])}<span>${esc(mobMeta[1])}</span></span>${ic('search').replace('class="svi"','class="svi mp-s"')}</button></div>${areasOn()?'<p class="mut" style="margin:0;font-size:14px">The phone menu follows the part you are in. To pick your own buttons, turn off <b>Home with parts</b> in Features.</p>':`<div class="mob-field"><label>Mobile bottom bar (${mobNavList.length} of 5)</label><div class="mob-bar-pills">${mobNavList.map(k=>{const m=mobNavPool.find(x=>x[0]===k)||[k,k,'star'];return `<span class="mob-bar-pill">${ic(m[2])}<span>${esc(m[1])}</span>${mobNavList.length>2?`<button type="button" data-a="mob-nav-toggle" data-v="${k}" aria-label="Remove ${esc(m[1])}">✕</button>`:''}</span>`}).join('')}${mobNavList.length<5&&availMob.length?`<button type="button" id="set-mob-add" class="mob-add-btn" data-a="mob-pick-add">＋ Add tab…</button>`:''}</div></div>`}</div><div class="mob-acts"><button type="button" class="btn" data-a="mob-save"${dirty?'':' disabled'}>Save</button><button type="button" class="btn alt" data-a="mob-default"${isDef?' disabled':''}>Default</button>${dirty?'<button type="button" class="btn alt" data-a="mob-nav-reset">Cancel</button>':''}${statusHtml}</div></div>${areasOn()?'':`<div class="mob-prev-wrap"><div class="mob-prev-phone" aria-hidden="true"><div class="mob-prev-top"><span>9:41</span><span class="mob-prev-notch"></span><span>100%</span></div><div class="mob-prev-body"><div class="mob-prev-h">${ic(effMeta[2])}<span>${esc(effMeta[1])}</span></div>${liveBody}</div><div class="mob-prev-bar">${prevBar}</div></div><span class="mob-prev-cap">Live mobile preview</span></div>`}</div></section><div class="gap"></div><section class="zone">
    <div class="theme-hd"><h3>Theme</h3><div class="theme-seg" role="group" aria-label="Display mode">${THEME_MODES.map(mode=>`<button class="chip ${mode===themeMode?'on':''}" type="button" data-theme-mode="${mode}" aria-pressed="${mode===themeMode}">${mode[0].toUpperCase()+mode.slice(1)}</button>`).join('')}</div></div>
    <p class="lbl" style="margin:0">Color palette</p>
    <div class="theme-options">${THEME_PICKS.map(([id,label])=>{const [,bg,accent,darkBg,darkAccent]=THEMES[id];return `<button type="button" class="theme-option" data-theme-choice="${id}" aria-pressed="${id===theme}" style="--sample-bg:light-dark(${bg},${darkBg});--sample:light-dark(${accent},${darkAccent})"><span class="theme-swatch" aria-hidden="true"></span><span>${label}</span></button>`}).join('')}<button type="button" class="theme-option" data-theme-choice="custom" aria-pressed="${theme==='custom'}" style="--sample-bg:${ct.bg};--sample:${ct.accent}"><span class="theme-swatch" id="theme-custom-sw" aria-hidden="true"></span><span>Custom</span></button></div>
    <div class="theme-custom-box" id="theme-custom-box"${theme==='custom'?'':' hidden'}>
      <div class="theme-custom-hd"><b>Custom colors</b><button type="button" class="chip" data-a="theme-custom-reset" style="min-height:30px;padding:3px 10px;border-radius:9px;font-size:12px">Reset</button></div>
      <div class="theme-custom-grid">
        <label class="theme-pick"><input type="color" id="theme-pick-accent" value="${ct.accent}"><span><b>Buttons &amp; Highlights</b><small>Active tabs, links · <code id="theme-pick-accent-hex">${ct.accent}</code></small></span></label>
        <label class="theme-pick"><input type="color" id="theme-pick-bg" value="${ct.bg}"><span><b>Background</b><small>Page &amp; cards · <code id="theme-pick-bg-hex">${ct.bg}</code></small></span></label>
        <label class="theme-pick"><input type="color" id="theme-pick-text" value="${ct.text||autoInkForBg(ct.bg)}"><span><b>Text</b><small>Headings &amp; body · <code id="theme-pick-text-hex">${ct.text||'Auto'}</code></small></span></label>
      </div>
    </div>
  </section>`;
}
applyTheme();

const mediaLoadingBadge=(message,{hidden=false,playback=false}={})=>`<div class="media-loading-badge" role="status"${playback?' data-media-playback-loading':''}${hidden?' hidden':''}>
  <span class="aw-watch-loading-icon" aria-hidden="true"></span><span class="sr-only">${esc(message)}</span></div>`;

function pageLoader(message='Loading…'){
  return `<div class="page-loader mut"><span aria-hidden="true">${esc(message)}</span>${mediaLoadingBadge(message)}</div>`;
}
// Observe one footer per request. Error and retry controls stay manual.
function loadWhenNear(el,load){
  if(!el||el.disabled||!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>{
    if(!el.isConnected){observer.disconnect();return}
    if(!entries.some(entry=>entry.isIntersecting))return;
    observer.disconnect();
    if(!el.disabled)load();
  },{rootMargin:'0px 0px 650px'});
  observer.observe(el);
  return observer;
}
