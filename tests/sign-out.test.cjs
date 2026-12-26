/* Signing out leaves nothing for the next person on the same computer, and nothing unsent is thrown away without asking. */
const test=require('node:test'),assert=require('node:assert');
const {cloud,device}=require('./fake-devices.cjs');
const NOTES='amlq-daily-notes',KEYNAME='amlq-gemini-key',note=t=>[{id:t,text:t,done:false}];
async function signedIn(uid='anna',db=cloud()){const d=device(db);await d.signIn(uid);d.set(NOTES,note('anna-note'));d.set(KEYNAME,'anna-secret');d.set('amlq-coins',40);await d.push();return {db,d}}
const saved=(db,uid)=>JSON.stringify([...db.docs].filter(([p])=>p.startsWith('users/'+uid+'/')));

test('the next person gets nothing from the one before',async()=>{
  const {db,d}=await signedIn();d.store.setItem('rq-gittoken:host','secret');
  await d.syncSignOut();
  assert.equal(d.page.modals.length,0);assert.equal(d.page.reloads,1);
  assert.deepEqual(d.keys().filter(k=>/note|key|coins|token|email/.test(k)),[]);
  const next=d.reopen();await next.signIn('ben');await next.push();
  assert.doesNotMatch(saved(db,'ben'),/anna/);assert.equal(db.kv('ben','amlq-coins'),undefined);
  assert.match(saved(db,'anna'),/anna-note/);next.close();
});
test('sign out and in again: everything is back',async()=>{
  const {d}=await signedIn();d.PROJS.push({id:'p1',name:'Maths',labs:[],qs:[],files:{}});d.saveProjects();
  await d.syncSignOut();assert.equal(d.page.modals.length,0);
  const again=d.reopen();await again.signIn('anna');
  assert.equal(again.get(NOTES)[0].id,'anna-note');assert.equal(again.get('amlq-coins'),40);assert.equal(again.get('amlq-projects')[0].name,'Maths');again.close();
});
test('a change made a moment ago, also while another save is running, is sent first',async()=>{
  const {db,d}=await signedIn();d.set(NOTES,note('one'));const busy=d.syncPush();d.set(NOTES,note('two'));
  await d.syncSignOut();await busy;assert.match(saved(db,'anna'),/two/);assert.equal(d.page.reloads,1);
});
test('no internet with unsent changes: it asks, and keeps them',async()=>{
  const {db,d}=await signedIn();d.net.on=false;d.set(NOTES,note('offline'));
  await d.syncSignOut();
  assert.equal(d.page.modals.length,1);assert.equal(d.page.reloads,0);assert.ok(d.SY.user);assert.equal(d.get(NOTES)[0].id,'offline');
  d.net.on=true;await d.syncSignOut();assert.match(saved(db,'anna'),/offline/);assert.equal(d.page.reloads,1);
});
test('unsent changes from an earlier visit are noticed too',async()=>{
  const {d}=await signedIn();d.net.on=false;d.set(NOTES,note('earlier'));
  const later=d.reopen();later.net.on=false;later.SY.user={uid:'anna'};
  await later.syncSignOut();assert.equal(later.page.modals.length,1);assert.equal(later.get(NOTES)[0].id,'earlier');
  await later.page.modals[0].run();await later.settle();assert.equal(later.page.reloads,1);assert.equal(later.get(NOTES),null);
});
test('no internet but nothing unsent: no question',async()=>{
  const {d}=await signedIn();d.net.on=false;await d.syncSignOut();assert.equal(d.page.modals.length,0);assert.equal(d.page.reloads,1);
});
test('question files too big to sync: it asks first',async()=>{
  const {d}=await signedIn();d.PROJS.push({id:'big',name:'Big one',labs:[],qs:[],files:{a:'x'.repeat(910000)}});d.saveProjects();
  await d.syncSignOut();assert.equal(d.page.modals.length,1);assert.match(d.page.modals[0].body,/Big one/);assert.equal(d.PROJS[0].files.a.length,910000);d.close();
});
test('a browser that was signed out before this fix is cleared for someone else, kept for the same person',async()=>{
  const {db,d}=await signedIn();const old=d.all();d.close();old['amlq-sync-uid']='""'; // how the old version left it
  const ben=device(db,{store:old});await ben.signIn('ben');assert.equal(ben.page.reloads,1);assert.equal(ben.get(NOTES),null);
  const noSince={...old};delete noSince['amlq-sync-since'];
  const cat=device(db,{store:noSince});await cat.signIn('cat');assert.equal(cat.get(NOTES),null);
  const anna=device(db,{store:old});await anna.signIn('anna');assert.equal(anna.page.reloads,0);assert.equal(anna.get(NOTES)[0].id,'anna-note');anna.close();
});
test('work done before the very first sign-in is kept',async()=>{
  const db=cloud(),d=device(db,{store:{[NOTES]:JSON.stringify(note('early'))}});await d.signIn('dan');await d.push();
  assert.equal(d.page.reloads,0);assert.match(saved(db,'dan'),/early/);d.close();
});
test('nothing is written back after the clearing, and a second open tab clears itself',async()=>{
  const {d}=await signedIn();const other=d.reopen();await other.signIn('anna');
  await d.syncSignOut();d.set('amlq-aw-pos',{x:1});assert.equal(d.get('amlq-aw-pos'),null);
  other.storageEvent('amlq-sync-uid',null);assert.equal(other.page.reloads,1);other.set('amlq-aw-pos',{x:1});assert.equal(other.get('amlq-aw-pos'),null);other.close();
});
