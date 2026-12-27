import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=name=>readFileSync(new URL('../frontend/pages/'+name+'.js',import.meta.url),'utf8');
const fun=source('fun/fun-pages'),editor=source('new-design/edit-list');
const chunk=(src,start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
function fixture(id){
  const storage=new Map(),ctx={FUN_CUR_FOLDER:id,VIEW:'entertainment',FUN_FOLDERS_KEY:'folders',
    NEW_DESIGN:true,FEAT:{games:true},areasOn:()=>true,signedOutVisitor:()=>false,
    ls:{get:(k,d)=>structuredClone(storage.get(k)??d),set:(k,v)=>storage.set(k,structuredClone(v))},
    NAV_ED:{},esc:String,AbortSignal,structuredClone,arcPuzLast:()=>'puz',bonusQuizOwner:()=>false,
    window:{},app:{querySelector:()=>null},navRender:()=>{},ndPicture:key=>'<svg>'+key+'</svg>'};
  runInNewContext(chunk(source('shared/sidebar'),'function navFindAndRemove','function navInsertAfter'),ctx);
  runInNewContext(chunk(fun,'function funAllCatalog','function openFunPagePicker')+
    chunk(fun,'const editBarHTML','function funEditRow')+chunk(fun,'function funFolderPage','function entertainmentPage')+
    editor.slice(0,editor.indexOf('/* ---------- dragging')),ctx);
  ctx.action=a=>ctx.listAction('lst-'+a,{dataset:{}});
  return ctx;
}

for(const id of ['music','tools'])test(id+' keeps illustrated cards and Games controls in edit mode',()=>{
  const c=fixture(id);
  c.funFolderPage(id);
  c.action('edit');
  c.funFolderPage(id);
  const html=c.app.innerHTML;
  for(const cls of ['el-grip','el-x','d2-pic'])assert.equal(html.split('class="'+cls+'"').length-1,c.NAV_ED.draft.length);
  for(const a of ['name','save','cancel','folder','reset','add'])assert.ok(html.includes('data-a="lst-'+a+'"'));
  assert.doesNotMatch(html,/fun-ed-card/);
});

test('Folder moves and names are drafts until saved and survive reopening',()=>{
  const c=fixture('tools'),music=()=>c.funLoadFolders().find(f=>f.id==='music');
  c.action('edit');
  c.NAV_ED.draft.push({page:'guitar'});
  c.action('cancel');
  assert.ok(music().items.includes('guitar'));
  c.action('edit');
  c.NAV_ED.draft.push({type:'section',id:'sec1',label:'Practice',items:[{id:'item-guitar',page:'guitar',label:'Strings'}]});
  c.action('save');
  assert.ok(!music().items.includes('guitar'));
  c.funFolderPage('tools');
  assert.match(c.app.innerHTML,/Practice/);
  assert.match(c.app.innerHTML,/Strings/);
});

test('Old abstract drawings are replaced by recognizable covers for item and anime',()=>{
  const c=fixture('music');
  for(const [label,subject] of [['Item','items'],['anime','anime']]){
    const drawing={name:label,shapes:[['circle','#abcdef',120,30,50]]};
    const pic=c.folderPic({id:'s',label,drawing});
    assert.ok(pic.includes('data-subject="'+subject+'"'));
    assert.doesNotMatch(pic,/#abcdef/);
  }
});

test('Explicit anime boy names override saved generic portraits and keep their palette',()=>{
  const c=fixture('music');
  for(const label of ['anime boy','Anime Boys','Male Anime','anime_boy']){
    const sec={id:'s',label,drawing:{name:label,subject:'anime',palette:'forest'}};
    const pic=c.folderPic(sec);
    assert.match(pic,/data-subject="anime-boy"/);
    assert.match(pic,/#225650/);
    assert.notEqual(pic.replace('anime-boy','anime'),c.folderPic({...sec,label:'anime girl',drawing:{...sec.drawing,name:'anime girl'}}));
  }
  assert.match(c.folderPic({id:'s',label:'anime girl'}),/data-subject="anime"/);
});

test('LM Studio can pick illustrations but cannot supply markup or outside resources',async()=>{
  const c=fixture('music'),sec={id:'sec-a',label:'Holiday',cover:true,items:[]};
  c.app.querySelectorAll=()=>[];
  c.CSS={escape:String};
  c.window.aiBridge={askLocal:async messages=>{
    assert.match(messages.at(-1).content,/Holiday/);
    return {text:JSON.stringify({subject:'travel',palette:'forest'})};
  }};
  await c.paintFolder(sec);
  assert.match(c.folderPic(sec),/mrt/);
  c.window.aiBridge.askLocal=async()=>({text:'{"subject":"<script>","palette":"forest"}'});
  await c.paintFolder(sec);
  assert.equal(sec.drawing.subject,'travel');
  c.window.aiBridge.askLocal=async()=>{throw Error('offline')};
  await c.paintFolder(sec);
  assert.match(c.folderPic(sec),/mrt/);
});

test('Open a saved folder on its own page and add directly to it',()=>{
  const c=fixture('music');
  c.action('edit');
  c.NAV_ED.draft.push({type:'section',id:'sec1',label:'Item',cover:true,items:[]});
  c.action('save');
  c.funFolderPage('music');
  assert.doesNotMatch(c.app.innerHTML,/This folder is empty|group-sec1/);
  Object.assign(c,{scrollY:0,scrollTo(){},document:{body:{classList:{toggle(){}}}},areaOf:()=>'',AREA_NAME:{},showModal:(a,b,t,ok)=>ok(),cmdPick:({onPick})=>onPick({v:'guitar',t:'Guitar'})});
  c.listAction('lst-open',{dataset:{v:'sec1'}});
  assert.equal(c.VIEW,'folder-detail');
  assert.match(c.app.innerHTML,/lst-inside-add/);
  assert.doesNotMatch(c.app.innerHTML,/Piano/);
  c.action('inside-add');
  c.listDraw();
  assert.match(c.app.innerHTML,/Guitar/);
  assert.equal(c.funLoadFolders().find(f=>f.id==='music').layout.find(x=>x.id==='sec1').items[0].page,'guitar');
});

test('Search uses current locations, handles multiple placements and ignores removed legacy memberships',()=>{
  const c=fixture('music');
  const rows={games:[],cool:[{page:'story'},{page:'fun-folder:music'}],'':[{page:'analytics'}]};
  Object.assign(c,{AREA_NAME:{games:'Games',cool:'Cool stuff'},homeParts:()=>({order:['games','cool'],off:[]}),fabItems:()=>[],areaNav:(p,f,a)=>rows[a],
    homeExcludedPages:()=>new Set(['start']),ALL_CMD_ID:{Chess:'chess','K Sing':'ksing'},fabPageAvailable:()=>true,
    entOn:()=>false,canMediaAdmin:()=>false,ISADMIN:false});
  runInNewContext(chunk(source('shared/quick-search'),'function cmdCatalog','function cmdClose'),c);
  const badge=t=>c.cmdCatalog().map(c.cmdLocations()).find(x=>x.t===t).cat;
  assert.equal(badge('AI Story'),'Cool stuff');
  assert.equal(badge('Guitar'),'Music');
  assert.equal(badge('Chess'),'Not in a folder');
  assert.equal(badge('Settings — AI'),'Settings');
  rows.games.push({type:'section',label:'Favourites',items:[{page:'story'},{page:'karaoke'}]});
  assert.equal(badge('AI Story'),'Favourites · Cool stuff');
  assert.equal(badge('K Sing'),'Favourites');
  rows.cool.shift();
  rows.games[0].label='Creative';
  assert.equal(badge('AI Story'),'Creative');
  rows.games=[];
  assert.equal(badge('AI Story'),'Not in a folder');
});

test('New cover subjects can use a local model symbol or clarification without changing the name',async()=>{
  const c=fixture('music'),sec={id:'s',label:'Ocean life'};
  c.app.querySelectorAll=()=>[];
  c.window.aiBridge={askLocal:async()=>({text:'{"subject":"symbol","symbol":"🐋","palette":"forest"}'})};
  await c.paintFolder(sec);
  assert.match(c.folderPic(sec),/🐋/);
  let answer;
  c.askText=(title,label,value,ok,reply)=>{answer=reply};
  c.window.aiBridge.askLocal=async()=>({text:'{"unclear":true}'});
  await c.paintFolder(sec);
  assert.equal(typeof answer,'function');
  answer('cat');
  assert.equal(sec.label,'Ocean life');
  assert.match(c.folderPic(sec),/🐈/);
  c.window.aiBridge.askLocal=async()=>({text:'{"symbol":"<script>","subject":"symbol"}'});
  await c.paintFolder(sec);
  assert.doesNotMatch(c.folderPic(sec),/<script>/);
  assert.match(c.folderPic(sec),/🐈/);
});

test('All pages follows visible Home links, folder order and shortcuts after moves',()=>{
  const c=fixture('music');
  const rows={'':[{page:'news'},{page:'analytics'}],cool:[{page:'story',label:'Comics'},{page:'fun-folder:music'}],games:[{page:'chess'}]};
  const parts={order:['games','cool'],off:['games']};
  Object.assign(c,{AREA_NAME:{games:'Games',cool:'Cool stuff'},homeParts:()=>parts,areaNav:(p,f,a)=>rows[a],
    fabItems:()=>[['page:lang','','',true]],homeExcludedPages:()=>new Set(['start']),areaLabel:x=>x.name,ndEditShown:r=>r.label});
  runInNewContext(chunk(source('shared/quick-search'),'const pageLocationId','function cmdClose')+
    chunk(source('new-design/all-pages'),'function allPageGroups','function allPages()'),c);
  const pages=new Map(['analytics','story','news','chess','piano','lang','read'].map(id=>[id,{id,name:id}]));
  const groups=()=>Object.fromEntries(c.allPageGroups(pages).map(g=>[g.label,Array.from(g.items,x=>x.title||x.name)]));
  assert.deepEqual(groups(),{Home:['news','analytics'],'Cool stuff':['Comics'],Music:['piano'],Shortcuts:['lang'],'Not in a folder':['chess','read']});
  assert.equal(c.cmdLocations()({v:'news'}).cat,'Home');
  rows['']=[{type:'section',label:'Books',items:[{page:'read'}]}];
  rows.cool=[];
  parts.off=[];
  assert.deepEqual(groups(),{Books:['read'],Games:['chess'],Shortcuts:['lang'],'Not in a folder':['analytics','story','news','piano']});
});

test('clear cover descriptions and named artwork work without a local model',async()=>{
  const c=fixture('music'),sec={id:'s',label:'Other'};
  let calls=0,answer;
  c.window.aiBridge={askLocal:async()=>{calls++}};
  c.app.querySelectorAll=()=>[];
  c.askText=(title,label,value,ok,reply)=>{answer=reply};
  await c.paintFolder(sec);
  assert.equal(typeof answer,'function');
  answer('Please draw me a picture of a cat!');
  assert.match(c.folderPic(sec),/🐈/);
  assert.equal(sec.label,'Other');
  await c.paintFolder(sec,'anime boy');
  assert.match(c.folderPic(sec),/data-subject="anime-boy"/);
  assert.equal(calls,0);
});
