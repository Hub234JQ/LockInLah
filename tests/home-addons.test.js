import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const src=readFileSync(new URL('../frontend/pages/new-design/areas.js',import.meta.url),'utf8');
const part=(from,to)=>src.slice(src.indexOf(from),src.indexOf(to));
const ctx={ls:{get:()=>false},homeArt:()=>'',ndPicture:()=>'',areaIcon:()=>'',ic:name=>'<svg>'+name+'</svg>'};
runInNewContext(part('const HOME_FB_PAL','function areaNext')+part('function homeAddonMenu','function startPage'),ctx);

test('Add-ons always has artwork even for an unknown page or icon',()=>{
  const page={id:'future-page',ic:'unknown'};
  const pic=ctx.homeCardPic(page);
  assert.match(pic,/ar-fb.*<svg>folder/);
  assert.equal(ctx.homeCardPic(page),pic);
});

test('Study omits the legacy Tools group while retaining custom folders',()=>{
  const own=[{id:'sec-area-tools'},{id:'custom'}];
  const study={navParts:()=>({study:own,home:own}),navPartFit:x=>x};
  runInNewContext(part('function areaNav','  if(phone){')+'}',study);
  assert.deepEqual(study.areaNav(false,false,'study'),[own[1]]);
  assert.equal(study.areaNav(false,false,'home'),own);
});

test('Automatic sidebar folder groups loose pages without changing saved layout',()=>{
  const custom={type:'section',items:[]};
  const list=[{page:'start'},{page:'all'},{page:'news'},custom,{page:'analytics'}];
  const menu=ctx.homeAddonMenu(list);
  assert.equal(menu[2].id,'sec-home-addons');
  assert.equal(menu[2].open,false);
  assert.equal(menu[2].items.map(x=>x.page).join(','),'news,analytics');
  assert.equal(menu[3],custom);
  assert.equal(list.length,5);
});

const folderSource=readFileSync(new URL('../frontend/pages/fun/fun-pages.js',import.meta.url),'utf8');
const menuSource=readFileSync(new URL('../frontend/pages/new-design/edit-menu.js',import.meta.url),'utf8');
function menus(data){
  const ctx={bonusQuizOwner:()=>false,NEW_DESIGN:true,FEAT:{},areasOn:()=>true,FUN_FOLDERS_KEY:'folders',
    ls:{get:(k,d)=>structuredClone(data[k]??d),set:(k,v)=>data[k]=structuredClone(v)}};
  runInNewContext(folderSource.slice(folderSource.indexOf('const MUSIC_PAGES'),folderSource.indexOf('function openFunPagePicker'))+
    menuSource.slice(menuSource.indexOf('const NAV_PARTS'),menuSource.indexOf('const ndEditLocked')),ctx);
  return ctx;
}

test('Music groups all three pages once in new and existing layouts',()=>{
  for(const data of [{},{folders:[{id:'tools',items:['guitar','piano','read']},{id:'games',items:['dance']}]}]){
    const m=menus(data);
    for(const list of [m.funLoadFolders(),m.funLoadFolders()]){
      assert.equal(list.find(f=>f.id==='music').items.join(','),'guitar,dance,piano');
      assert.ok(list.filter(f=>f.id!=='music').every(f=>!f.items.some(x=>['guitar','dance','piano'].includes(x))));
      assert.ok(list.find(f=>f.id==='tools').items.includes('read'));
    }
  }
});

test('Saved menus use Bible and Music while keeping personal names and positions',()=>{
  const m=menus({'amlq-nav-parts':{home:[{page:'read',label:'Daily Read'}],
    cool:[{page:'dance'},{page:'read',label:'Devotions'},{page:'piano'}]}});
  const parts=m.navParts();
  assert.equal(parts.home[0].label,'Bible');
  assert.equal(parts.cool.map(x=>x.label).join(','),'Music,Devotions');
});

test('compression shortcut respects permissions, custom placement and removal',()=>{
  const saved={home:[{page:'news'}]};
  const m=menus({'amlq-nav-parts':saved});
  assert.equal(m.navParts().home.length,1);
  m.bonusQuizOwner=()=>true;
  assert.equal(m.navParts().home[1].page,'video-shrink');
  saved.cool=[{type:'section',items:[{page:'video-shrink'}]}];
  assert.equal(m.navParts().home.length,1);
  saved.cool=[];saved.shrinkOffered=true;
  assert.equal(m.navParts().home.length,1);
});
