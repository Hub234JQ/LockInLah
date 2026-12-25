// The page keeps its const and let names private. A file in frontend/js/ that checks `typeof NAME` for one of them
// would always get "undefined" and quietly skip its work, so every such name must be shared in navigation.js.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),page=fs.readFileSync(path.join(root,'index.html'),'utf8');
const nav=fs.readFileSync(path.join(root,'frontend/pages/shared/navigation.js'),'utf8');
test('names that separate files read from the page are shared',()=>{
  const hidden=new Set([...page.matchAll(/^(?:const|let|class) ([A-Za-z_$][\w$]*)/gm)].map(m=>m[1]));
  const shared=nav.match(/Object\.entries\(\{(VIEW:.*?)\}\)\)/)[1],missing=[];
  for(const file of fs.readdirSync(path.join(root,'frontend/js')).filter(f=>f.endsWith('.js'))){
    const text=fs.readFileSync(path.join(root,'frontend/js',file),'utf8');
    for(const name of new Set([...text.matchAll(/typeof ([A-Za-z_$][\w$]*)/g)].map(m=>m[1]))){
      if(!hidden.has(name)||new RegExp(`(?:const|let|var|function|class)\\s+${name.replace(/\$/g,'\\$')}\\b`).test(text))continue;
      if(!shared.includes(name+':()=>'+name)&&!page.includes(`window.${name}=`))missing.push(`${file}: ${name}`);
    }
  }
  assert.deepEqual(missing,[]);
});
