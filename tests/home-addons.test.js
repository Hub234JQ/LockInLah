import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const src=readFileSync(new URL('../frontend/pages/new-design/areas.js',import.meta.url),'utf8');
const part=(from,to)=>src.slice(src.indexOf(from),src.indexOf(to));
const ctx={ls:{get:()=>false},homeArt:()=>'',ndPicture:()=>'',areaIcon:()=>'',ic:name=>'<svg>'+name+'</svg>'};
runInNewContext(part('const HOME_FB_PAL','function areaNext')+part('function reorderHomePages','function startPage'),ctx);

test('Add-ons always has artwork even for an unknown page or icon',()=>{
  const page={id:'future-page',ic:'unknown'};
  const pic=ctx.homeCardPic(page);
  assert.match(pic,/ar-fb.*<svg>folder/);
  assert.equal(ctx.homeCardPic(page),pic);
});

test('Home ordering skips hidden entries and preserves unrelated folder members',()=>{
  const folder={type:'section',items:[{id:'c'},{id:'d'}]};
  const list=[{id:'a'},{id:'hidden'},{id:'b'},folder];
  assert.ok(ctx.reorderHomePages(list,['a','b','c','d'],0,1));
  assert.deepEqual(list.slice(0,3).map(x=>x.id),['b','hidden','a']);
  assert.ok(ctx.reorderHomePages(list,['b','a','c','d'],1,3));
  assert.deepEqual(folder.items.map(x=>x.id),['c','d','a']);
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
