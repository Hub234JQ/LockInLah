/* Job 4 Save & Sync regression tests: P2/P5, P6/P8, P7, P11, and Quiz <-> Timetable date links. */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {cloud,device,tick}=require('./fake-devices.cjs');
const NOTES='amlq-daily-notes',note=t=>[{id:t,text:t,done:false}];

test('P2: cached empty snapshot (fromCache) never overwrites newer cloud data',async()=>{
  const db=cloud();
  // Seed cloud with newer data from another device
  const phone=device(db,{name:'phone'});
  await phone.signIn('anna');
  phone.set(NOTES,note('new-from-phone'));
  await phone.push();
  phone.close();

  // Old laptop starts with stale local data and hits a cached empty Firestore snapshot
  const laptop=device(db,{name:'laptop',store:{[NOTES]:JSON.stringify(note('stale-laptop'))}});
  laptop.SY.retryBaseMs=80;
  laptop.net.fromCache=true;
  await laptop.signIn('anna');
  // Must NOT overwrite cloud while fromCache is true
  assert.match(db.kv('anna',NOTES).v,/new-from-phone/);
  assert.equal(laptop.SY.synced,false);
  assert.ok(laptop.SY.startFails>=1);
  assert.match(laptop.SY.status,/Waiting for connection|Syncing/i);

  // Connection returns: scheduled retry fetches real server snapshot and keeps cloud data
  laptop.net.fromCache=false;
  await tick(350);
  await laptop.settle();
  assert.equal(laptop.SY.synced,true);
  assert.match(db.kv('anna',NOTES).v,/new-from-phone/);
  assert.ok(laptop.get(NOTES).some(x=>x.id==='new-from-phone'));
  laptop.close();
});

test('P5: transient start error and listener error recover via bounded backoff retry',async()=>{
  const db=cloud();
  const phone=device(db,{name:'phone'});
  await phone.signIn('anna');
  phone.set(NOTES,note('from-phone'));
  await phone.push();

  const laptop=device(db,{name:'laptop'});
  laptop.SY.retryBaseMs=40;
  await laptop.signIn('anna');

  // Simulate transient error during syncStart (e.g. reconnect / manual sync)
  laptop.SY.synced=false;
  laptop.net.fail='unavailable';
  await laptop.syncStart();
  assert.equal(laptop.SY.synced,false);
  assert.ok(laptop.SY.startFails>=1);

  // Clear transient error and let bounded backoff retry recover automatically
  laptop.net.fail='';
  await tick(200);
  await laptop.settle();
  assert.equal(laptop.SY.synced,true);
  assert.equal(laptop.SY.startFails,0);
  assert.equal(laptop.get(NOTES)[0].id,'from-phone');

  // Simulate onSnapshot listener dying with a transient error
  laptop.net.snapErr='unavailable';
  phone.set(NOTES,note('after-snap-err'));
  await phone.push();
  await tick(200);
  await laptop.settle();
  assert.ok(laptop.SY.unsub);
  assert.equal(laptop.get(NOTES)[0].id,'after-snap-err');
  phone.close();laptop.close();
});

test('P5: transient write error retries with bounded backoff and succeeds on recovery',async()=>{
  const db=cloud();
  const d=device(db);
  d.SY.retryBaseMs=40;
  await d.signIn('anna');

  d.net.fail='unavailable';
  d.set(NOTES,note('queued-note'));
  await d.push();
  assert.ok(d.SY.pushFails>=1);
  assert.equal(db.kv('anna',NOTES),undefined);

  d.net.fail='';
  await tick(250);
  await d.settle();
  assert.equal(d.SY.pushFails,0);
  assert.match(db.kv('anna',NOTES).v,/queued-note/);
  d.close();
});

test('P6: oversized UTF-8 key (>950 KB, including CJK) is isolated without blocking other keys',async()=>{
  const db=cloud();
  const d=device(db);
  await d.signIn('anna');

  // 350,000 Chinese chars is 350k JS chars (<900k) but 1,050,000 UTF-8 bytes (>950 KB)
  const bigCjk='中'.repeat(350000);
  d.set('amlq-ideas',{p:[{id:'big',t:bigCjk}]});
  d.set(NOTES,note('small-note'));
  await d.push();

  // Small note MUST sync; oversized key MUST be skipped and reported in status
  assert.match(db.kv('anna',NOTES).v,/small-note/);
  assert.equal(db.kv('anna','amlq-ideas'),undefined);
  assert.ok(d.SY.oversized.has('amlq-ideas'));
  assert.match(d.SY.status,/Skipped.*amlq-ideas.*950 KB/i);

  // Oversized CJK project strips files:{} using UTF-8 byte size
  d.PROJS.push({id:'cjk1',name:'Chinese',labs:[],qs:[],files:{doc:'漢'.repeat(350000)}});
  d.saveProjects();
  await d.push();
  const savedProj=JSON.parse(db.kv('anna','proj~cjk1').v);
  assert.deepEqual(savedProj.files,{});
  d.close();
});

test('P8: QuotaExceededError warns user and prevents syncApply from marking unstored doc as known',async()=>{
  const db=cloud();
  const d=device(db);
  await d.signIn('anna');

  // Simulate full localStorage on local write
  d.store.quotaFull=true;
  d.set(NOTES,note('cannot-fit'));
  assert.equal(d.SY.storageFull,true);
  assert.match(d.SY.status,/storage is full/i);
  assert.equal(d.page.tells.length,1);

  // Simulate remote doc arriving while storage is full: must NOT be recorded in amlq-sync-known
  const applied=d.run(`syncApply('amlq-daily-notes',{v:'[{"id":"remote"}]',t:${Date.now()},dev:'other'})`);
  assert.equal(applied,false);
  d.store.quotaFull=false;
  const known=d.get('amlq-sync-known')||{};
  assert.equal(known[NOTES],undefined);
  d.close();
});

test('P7: deleting a project cleans timeline/quiz/tracker refs and never resurrects on second device or reload',async()=>{
  const db=cloud();
  const laptop=device(db,{name:'laptop'});
  const phone=device(db,{name:'phone'});
  await laptop.signIn('anna');
  await phone.signIn('anna');

  // Create project with timeline, quiz sets, test-date, tracker, and pin
  laptop.PROJS.push({id:'p99',name:'Physics',labs:[],qs:[],files:{}});
  laptop.saveProjects();
  laptop.set('amlq-timeline:p99',[{id:'ev1',title:'Physics Test 1',date:'2027-01-15',kind:'test'}]);
  laptop.set('amlq-p-p99:quiz-sets',[{id:'qs1',name:'Quiz 1',separate:true}]);
  laptop.set('amlq-p-p99:test-date',{date:'2027-01-15'});
  laptop.set('amlq-tracker',{cur:'t1',people:[{id:'t1',name:'Physics',proj:'p99',steps:[],todo:[]},{id:'t2',name:'Other',proj:'p2',steps:[],todo:[]}]});
  laptop.set('amlq-proj-pins',['p99','p2']);
  await laptop.push();
  await phone.settle();

  assert.equal(phone.PROJS.length,1);
  assert.equal(phone.get('amlq-timeline:p99').length,1);

  // Delete project on laptop (mirroring delProj: splice + save + add to DEADKEY + push)
  laptop.PROJS.splice(0,1);
  laptop.saveProjects();
  laptop.run(`rawSet(DEADKEY,JSON.stringify(['p99']))`);
  await laptop.push();
  await phone.settle();

  // Laptop references cleaned
  assert.equal(laptop.get('amlq-timeline:p99'),null);
  assert.equal(laptop.get('amlq-p-p99:quiz-sets'),null);
  assert.equal(laptop.get('amlq-p-p99:test-date'),null);
  assert.deepEqual(laptop.get('amlq-tracker').people.map(p=>p.id),['t2']);
  assert.deepEqual(laptop.get('amlq-proj-pins'),['p2']);

  // Phone received delete, persisted p99 in DEADKEY, and cleaned its local references
  assert.equal(phone.PROJS.length,0);
  assert.ok(phone.get('amlq-sync-deleted').includes('p99'));
  assert.equal(phone.get('amlq-timeline:p99'),null);
  assert.equal(phone.get('amlq-p-p99:quiz-sets'),null);
  assert.deepEqual(phone.get('amlq-tracker').people.map(p=>p.id),['t2']);

  // Stale remote timeline doc arriving after deletion must be ignored
  const staleApplied=phone.run(`syncApply('amlq-timeline:p99',{v:'[{"id":"ev1","title":"Old","date":"2027-01-15"}]',t:${Date.now()},dev:'other'})`);
  assert.equal(staleApplied,false);
  assert.equal(phone.get('amlq-timeline:p99'),null);

  // Reload phone: deleted project stays gone
  const phone2=phone.reopen();
  await phone2.signIn('anna');
  assert.equal(phone2.PROJS.length,0);
  assert.ok(phone2.get('amlq-sync-deleted').includes('p99'));
  laptop.close();phone2.close();
});

test('P11: SYNC_MIX merges blocked friends, TCG, watch history, Learn/Piano/Dance/DailyQuiz, saved runs, and best scores',()=>{
  const code=fs.readFileSync(path.join(__dirname,'../frontend/pages/account/merge-changes.js'),'utf8');
  const ctx=vm.createContext({});
  vm.runInContext(code+';this.merge=syncMergeValue;this.rx=SYNC_MIX;',ctx);
  const M=(id,b,m,t,mine=true)=>JSON.parse(JSON.stringify(ctx.merge(id,b,m,t,mine)));

  // Blocked friends
  assert.deepEqual(M('amlq-fr-blocked',['u1'],['u1','u2'],['u1','u3']).sort(),['u1','u2','u3']);

  // Card collection (keeps higher owned counts, wins, packs, merges binders/decks)
  const tcgB={owned:{c1:1},wins:2,packs:3,starter:1,decks:[{id:'d1',name:'Main',cards:['c1']}],binders:[{id:'b1',name:'Fav',cards:['c1']}]};
  const tcgM={...structuredClone(tcgB),owned:{c1:3,c2:1},wins:5,packs:4};
  const tcgT={...structuredClone(tcgB),owned:{c1:2,c3:2},wins:4,packs:7};
  const tcgOut=M('amlq-tcg-v2',tcgB,tcgM,tcgT,false);
  assert.deepEqual(tcgOut.owned,{c1:3,c2:1,c3:2});
  assert.equal(tcgOut.wins,5);assert.equal(tcgOut.packs,7);

  // Watch history (merged by m.id)
  const wh=M('amlq-aw-history',[{m:{id:1},at:1}],[{m:{id:2},at:2},{m:{id:1},at:1}],[{m:{id:3},at:3},{m:{id:1},at:1}]);
  assert.deepEqual(wh.map(x=>x.m.id).sort((a,b)=>a-b),[1,2,3]);

  // Learn, Piano, Dance (.log merged by at), Daily Quiz (higher xp/streak + merged doneByDate)
  const ln=M('amlq-learn',{seen:{a:'2026-12-01'},ok:{}},{seen:{a:'2026-12-01',b:'2026-12-02'},ok:{b:true}},{seen:{a:'2026-12-01',c:'2026-12-02'},ok:{c:true}});
  assert.deepEqual(Object.keys(ln.seen).sort(),['a','b','c']);
  const pi=M('amlq-piano',{done:{twinkle:1},rec:[]},{done:{twinkle:1,joy:1},rec:[{id:'r1',e:[]}]},{done:{twinkle:1,canon:1},rec:[{id:'r2',e:[]}]});
  assert.deepEqual(Object.keys(pi.done).sort(),['canon','joy','twinkle']);
  assert.deepEqual(pi.rec.map(r=>r.id).sort(),['r1','r2']);
  const dn=M('amlq-dance',{mode:'follow',log:[{at:100,p:80}]},{mode:'follow',log:[{at:200,p:90},{at:100,p:80}]},{mode:'follow',log:[{at:300,p:95},{at:100,p:80}]});
  assert.deepEqual(dn.log.map(x=>x.at).sort((a,b)=>a-b),[100,200,300]);
  const dq=M('amlq-daily-quiz-v1',{doneByDate:{'2026-12-25':['aml']},streak:1,lastStreakDay:'2026-12-25',xp:50},
    {doneByDate:{'2026-12-25':['aml'],'2026-12-26':['aml']},streak:2,lastStreakDay:'2026-12-26',xp:100},
    {doneByDate:{'2026-12-25':['aml'],'2026-12-26':['p1']},streak:3,lastStreakDay:'2026-12-26',xp:150},true);
  assert.deepEqual(dq.doneByDate['2026-12-26'].sort(),['aml','p1']);
  assert.equal(dq.streak,3);assert.equal(dq.xp,150);

  // Saved quiz runs
  const sv=M('amlq-p-egx:saved',{},{r1:{sig:'r1',i:2}},{r2:{sig:'r2',i:4}});
  assert.deepEqual(Object.keys(sv).sort(),['r1','r2']);

  // Best scores: higher wins for sprint/unlim/guess/blocks; lower wins for mines/sudoku
  assert.equal(M('amlq-sprint-best',undefined,1200,1550,true),1550);
  assert.equal(M('amlq-unlim-best',undefined,40,25,false),40);
  assert.deepEqual(M('amlq-guess-best',undefined,{'scene:Popular anime':700,'char:A':900},{'scene:Popular anime':850,'song:Openings':600},true),
    {'scene:Popular anime':850,'char:A':900,'song:Openings':600});
  assert.deepEqual(M('amlq-arcade-best',undefined,{'mines:easy':42000,'sudoku:easy':120000,'blocks':300},{'mines:easy':35000,'sudoku:easy':150000,'blocks':500},true),
    {'mines:easy':35000,'sudoku:easy':120000,'blocks':500});
});

test('Feature link: quiz test date creates/updates Timetable test event and legacy quiz dates surface in Timetable',()=>{
  const homeCode=fs.readFileSync(path.join(__dirname,'../frontend/pages/quiz/home.js'),'utf8');
  const ttCode=fs.readFileSync(path.join(__dirname,'../frontend/pages/timetable/page.js'),'utf8');
  const fn=(src,start,end)=>{const a=src.indexOf(start),b=src.indexOf(end,a);if(a<0||b<0)throw Error(start);return src.slice(a,b)};
  const store=new Map(),ls={get:(k,d)=>store.has(k)?JSON.parse(store.get(k)):d,set:(k,v)=>store.set(k,JSON.stringify(v))};
  const ctx=vm.createContext({
    ls,Math,String,Set,
    ovLoadProj:pid=>ls.get('amlq-timeline:'+pid,[]),
    ovSaveProj:(pid,a)=>ls.set('amlq-timeline:'+pid,a),
    ovValidDate:v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v),
    mainQuizName:()=>'Main quiz',
    quizSets:key=>ls.get(key+':quiz-sets',[])
  });
  vm.runInContext(fn(homeCode,'function syncQuizDateToTimetable','function editQuizSet')+';\n'+
    fn(ttCode,'function ttQuizDateEvents','function showSelectedProject')+';\n'+
    'this.syncDate=syncQuizDateToTimetable;this.ttQuizDateEvents=ttQuizDateEvents;',ctx);

  // Creating a quiz test date creates a Timetable test event linked by eventId
  const s1=ctx.syncDate('p1','Test 2','2027-02-10','');
  assert.ok(s1.eventId);
  let evs=ls.get('amlq-timeline:p1',[]);
  assert.equal(evs.length,1);
  assert.equal(evs[0].id,s1.eventId);
  assert.equal(evs[0].date,'2027-02-10');
  assert.equal(evs[0].kind,'test');

  // Updating the date updates the same Timetable event
  const s2=ctx.syncDate('p1','Test 2 Revised','2027-02-14',s1.eventId);
  assert.equal(s2.eventId,s1.eventId);
  evs=ls.get('amlq-timeline:p1',[]);
  assert.equal(evs.length,1);
  assert.equal(evs[0].date,'2027-02-14');
  assert.equal(evs[0].title,'Test 2 Revised');

  // Clearing the date removes the auto-created Timetable event
  const s3=ctx.syncDate('p1','Test 2 Revised','',s1.eventId);
  assert.equal(s3,null);
  assert.equal(ls.get('amlq-timeline:p1',[]).length,0);

  // Legacy unlinked quiz date surfaces in Timetable without duplicating existing events
  ls.set('amlq-p-p1:test-date',{date:'2027-03-01'});
  const legacy=ctx.ttQuizDateEvents([{id:'p1',name:'AML'}],[]);
  assert.equal(legacy.length,1);
  assert.equal(legacy[0].date,'2027-03-01');
  assert.equal(legacy[0].kind,'test');
  const deduped=ctx.ttQuizDateEvents([{id:'p1',name:'AML'}],[{_projectId:'p1',date:'2027-03-01',title:'Main quiz'}]);
  assert.equal(deduped.length,0);
});
