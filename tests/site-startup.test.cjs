const {test}=require('node:test');
const assert=require('node:assert/strict');
const scope='https://example.org/site/';
const source=require('node:fs').readFileSync(require.resolve('../sw.js'),'utf8');

function openPage(path,{saved=true,cache='default',offline=false}={}){
  const handlers={},stats={requests:0};
  const storage={match:async()=>saved?'saved':undefined,put:async()=>{}};
  const fresh={ok:true,headers:{get:()=> 'text/html'},clone:()=>({})};
  require('node:vm').runInNewContext(source,{
    self:{registration:{scope},addEventListener:(name,fn)=>handlers[name]=fn},
    URL,Request:class {},Response,setTimeout,caches:{open:async()=>storage},
    fetch:async()=>{stats.requests++;if(offline)throw Error('offline');return fresh}
  });
  handlers.fetch({request:{url:scope+path,mode:'navigate',method:'GET',cache},
    respondWith:p=>stats.result=p,waitUntil:()=>{}});
  return stats;
}
test('normal return visits avoid a redundant HTML transfer',async()=>{
  for(const path of ['','index.html']){
    const page=openPage(path);
    assert.equal(await page.result,'saved');
    assert.equal(page.requests,0);
  }
});
test('cold visits, update links, reload and privacy still check the network',async()=>{
  for(const page of [openPage('',{saved:false}),openPage('?upd=1'),openPage('',{cache:'reload'}),openPage('privacy.html')]){
    assert.ok((await page.result).ok);
    assert.equal(page.requests,1);
  }
  assert.equal(await openPage('?upd=1',{offline:true}).result,'saved');
});
