/* Round 1 (Part A) regression tests: T1, T2, D1, N1, C1, P2-3, P1-3, and navigation.js aiBridge. */
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {cloud,device}=require('./fake-devices.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'../frontend/pages',f),'utf8');
const slice=(src,from,to)=>{const a=src.indexOf(from),b=src.indexOf(to,a);if(a<0||b<0)throw Error('missing: '+from);return src.slice(a,b)};

test('T1 + T2: ovFmtTimeRange avoids AM PM duplication and ovParseMins parses 12h & rejects invalid times',()=>{
  const src=read('timetable/classes.js');
  const ctx=vm.createContext({});
  vm.runInContext(slice(src,'function ovFmtTimeRange','function ovFmtMin')+';this.fmt=ovFmtTimeRange;this.parse=ovParseMins;',ctx);

  // T1: AM/PM already present must not double-suffix
  assert.equal(ctx.fmt('1:00 PM - 3:00 PM',false),'1:00 PM - 3:00 PM');
  assert.equal(ctx.fmt('1:00 pm - 3:00 pm',false),'1:00 PM - 3:00 PM');
  assert.equal(ctx.fmt('13:00 - 15:00',false),'1:00 PM - 3:00 PM');
  assert.equal(ctx.fmt('09:30 - 11:30',false),'9:30 AM - 11:30 AM');
  assert.equal(ctx.fmt('13:00 - 15:00',true),'13:00 - 15:00');

  // T2: 12-hour AM/PM ranges and range validation
  assert.deepEqual(ctx.parse('1:00 PM - 3:00 PM'),{s:780,e:900});
  assert.deepEqual(ctx.parse('12:00 AM - 12:30 PM'),{s:0,e:750});
  assert.deepEqual(ctx.parse('09:00 - 11:30'),{s:540,e:690});
  assert.equal(ctx.parse('25:00 - 26:00'),null);
  assert.equal(ctx.parse('10:60 - 11:00'),null);
  assert.equal(ctx.parse('13:00 PM - 14:00 PM'),null);
  assert.equal(ctx.parse('0:00 AM - 1:00 AM'),null);
});

test('D1: tracker files use local date ovIso(new Date()) instead of UTC toISOString().slice(0,10)',()=>{
  for(const f of ['tracker/ai.js','tracker/linked-folder.js','tracker/page.js']){
    const src=read(f);
    assert.doesNotMatch(src,/new Date\(\)\.toISOString\(\)\.slice\(0,\s*10\)/,f);
    assert.match(src,/ovIso\(new Date\(\)\)/,f);
  }
});

test('N1: ntReminderTimes guards invalid date and time strings',()=>{
  const src=read('notes/bell-and-reminders.js');
  const ctx=vm.createContext({Date,Map,Number});
  vm.runInContext(slice(src,'function ntReminderTimes','function ntLeadLabel')+';this.fn=ntReminderTimes;',ctx);

  assert.deepEqual(ctx.fn('bad','',[0]),[]);
  assert.deepEqual(ctx.fn('2026-02-30','',[0]),[]);
  assert.deepEqual(ctx.fn('2026-12-27','25:00',[0]),[]);
  assert.deepEqual(ctx.fn('2026-12-27','12:99',[0]),[]);
  assert.deepEqual(ctx.fn(null,'',[0]),[]);
  const ok=ctx.fn('2026-12-27','14:30',[15,0]);
  assert.equal(ok.length,2);
  assert.equal(ok[0].fire-ok[1].fire,15*60000);
});

test('C1: calculator strips thousands commas and supports implicit multiplication',()=>{
  const src=read('shared/calculator.js');
  const ctx=vm.createContext({Math,Number,String,Error});
  vm.runInContext(slice(src,'function calculate','const calcState')+';this.calc=calculate;',ctx);

  assert.equal(ctx.calc('1,000+2,000'),'3000');
  assert.equal(ctx.calc('1,000,000 - 250,000'),'750000');
  assert.equal(ctx.calc('2(3+4)'),'14');
  assert.equal(ctx.calc('(1+2)(3+4)'),'21');
  assert.equal(ctx.calc('2sqrt(9)'),'6');
  assert.throws(()=>ctx.calc('2 3'),/Check the operators/);
});

test('P2-3: texHTML returns empty string for null, undefined, or blank input without throwing',()=>{
  const src=read('files/formulas.js');
  const ctx=vm.createContext({esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')});
  vm.runInContext(src+';this.texHTML=texHTML;',ctx);

  assert.equal(ctx.texHTML(null),'');
  assert.equal(ctx.texHTML(undefined),'');
  assert.equal(ctx.texHTML('   '),'');
  assert.match(ctx.texHTML('x^2'),/<math[^>]*>.*<msup><mi>x<\/mi><mn>2<\/mn><\/msup>.*<\/math>/);
});

test('P1-3: syncDeleteAccount removes song/char leaderboards, friendCode, aiShares, and owned sharedTrackers',async()=>{
  const db=cloud();
  const d=device(db);
  await d.signIn('anna');
  d.set('amlq-friend-code','ANNA1234');
  await d.push();

  // Seed extra Firestore docs that must be cleaned up on account delete
  db.put('songLeaderboard/anna',{score:900});
  db.put('charLeaderboard/anna',{score:850});
  db.put('friendCodes/ANNA1234',{uid:'anna',name:'Anna'});
  db.put('aiShares/anna',{on:true,allow:['ben']});
  db.put('aiShares/anna/calls/c1',{q:'hi'});
  db.put('aiShares/anna/replies/r1',{a:'hello'});
  db.put('sharedTrackers/tk-anna-1',{owner:'anna',name:'Project A'});
  db.put('sharedTrackers/tk-ben-1',{owner:'ben',name:'Other user'});

  let deletedAuth=false;
  d.SY.au={
    GoogleAuthProvider:function(){},
    reauthenticateWithPopup:async()=>{},
    deleteUser:async()=>{deletedAuth=true},
    signOut:async()=>{}
  };
  await d.run('syncDeleteAccount()');

  assert.equal(deletedAuth,true);
  assert.equal(db.docs.has('songLeaderboard/anna'),false);
  assert.equal(db.docs.has('charLeaderboard/anna'),false);
  assert.equal(db.docs.has('friendCodes/ANNA1234'),false);
  assert.equal(db.docs.has('aiShares/anna'),false);
  assert.equal(db.docs.has('aiShares/anna/calls/c1'),false);
  assert.equal(db.docs.has('aiShares/anna/replies/r1'),false);
  assert.equal(db.docs.has('sharedTrackers/tk-anna-1'),false);
  // Another user's shared tracker must remain untouched
  assert.equal(db.docs.has('sharedTrackers/tk-ben-1'),true);
  d.close();
});

test('navigation.js window.aiBridge has no duplicate warm key',()=>{
  const src=read('shared/navigation.js');
  const block=slice(src,'window.aiBridge={','/* how much the AI in use');
  const matches=block.match(/\bwarm\s*:/g)||[];
  assert.equal(matches.length,1);
});
