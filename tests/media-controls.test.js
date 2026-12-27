import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function getFunction(file,name,context){
  const source=readFileSync(new URL('../frontend/pages/watch/'+file,import.meta.url),'utf8');
  const start=source.indexOf('function '+name+'(');
  assert.ok(start>=0);
  return runInNewContext('('+source.slice(start,source.indexOf('\n}',start)+2)+')',context);
}

test('player offers distinct MP4 files and uses the selected title',()=>{
  const sources=[360,720,720].map(height=>({height,url:'https://example.org/'+height,filename:'demo.mp4'}));
  sources.push({url:'https://example.org/other',filename:'other.webm'});
  const options=getFunction('downloads.js','awPlayerDownloads',{
    AW:{sources},awBrowseSelection:()=>({title:'One / two'}),awDownloadUrl:url=>url
  })(false);
  assert.deepEqual(Array.from(options.files,file=>file.height),[360,720]);
  assert.equal(options.files[0].filename,'One _ two.mp4');
});

test('temporary keyword groups match whole words and keep original records intact',()=>{
  const group=getFunction('library-clips.js','awGroupLabel',{awFavoriteSource:()=> 'cloud'});
  const rules=[['forest','green park'],['sea']];
  assert.equal(group(Object.freeze({title:'A green-park'}),rules),'H · 1');
  assert.equal(group({title:'Sea view'},rules),'H · 2');
  assert.equal(group({title:'Season'},rules),'H · Other');
});
