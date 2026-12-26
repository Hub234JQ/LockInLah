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

test('LM Studio cover data renders as geometry, never HTML or external resources',async()=>{
  const c=fixture('music'),sec={id:'sec-a',label:'Travel',type:'section',cover:true,items:[]};
  c.app.querySelectorAll=()=>[];
  const shapes=[['rect','#776655',0,0,320,200],['circle','#112233',140,100,40],['poly','#eeffaa',10,20,150,180,290,20]];
  c.window.aiBridge={askLocal:async messages=>{
    assert.match(messages.at(-1).content,/Travel/);
    return {text:JSON.stringify(shapes)};
  }};
  await c.paintFolder(sec);
  assert.match(c.folderPic(sec),/#112233/);
  assert.equal(c.folderDrawing([...shapes,['rect','url(https://example.com)',0,0,20,20]]),'');
  assert.equal(c.folderDrawing([...shapes,['script','#ffeeaa',1,2,3]]),'');
  c.CSS={escape:String};
  c.window.aiBridge.askLocal=async()=>{throw Error('offline')};
  await c.paintFolder(sec);
  assert.match(c.folderPic(sec),/#112233/);
  assert.match(c.folderPic({id:'sec-b',label:'New'}),/<svg/);
});
