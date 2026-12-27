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

test('embedded sources accept only matching HTTPS catalog and player links',()=>{
  const awFrameSources={one:{host:'example.org',images:'images.example.org',path:'videos'}};
  const link=getFunction('sources.js','awFrameLink',{awFrameSources});
  assert.equal(link(new URL('https://example.org/videos/123/demo/?a=1')).src,'https://example.org/embed/123');
  assert.equal(link(new URL('https://example.org/embed/123')).source,'one');
  for(const value of ['http://example.org/embed/123','https://example.org.evil.com/embed/123','https://user@example.org/embed/123',
    'https://example.org:9000/embed/123','https://example.org/embed/123/script','https://example.org/videos/no-id']){
    assert.equal(link(new URL(value)),null);
  }
});

test('catalog cards deduplicate player IDs and restrict thumbnails to the configured host',()=>{
  const awFrameSources={one:{host:'example.org',images:'images.example.org',path:'videos'}};
  const awFrameLink=getFunction('sources.js','awFrameLink',{awFrameSources});
  const awFrameImage=getFunction('sources.js','awFrameImage',{awFrameSources,awWebUrl:v=>new URL(v)});
  const parse=getFunction('sources.js','awFrameItems',{URL,awFrameSources,awFrameLink,awFrameImage});
  const card=(href,image)=>({title:'Demo',getAttribute:()=>href,querySelector:()=>({getAttribute:()=>image})});
  const rows=parse({querySelectorAll:()=>[
    card('/videos/10/demo','https://images.example.org/demo.jpg'),
    card('/videos/10/duplicate','https://images.example.org/other.jpg'),
    card('/videos/11/next','https://external.example.org/demo.jpg'),
    card('https://other.example.org/videos/12/demo','https://images.example.org/no.jpg')
  ]},'one');
  assert.equal(rows.length,2);
  assert.equal(rows[0].image,'https://images.example.org/demo.jpg');
  assert.equal(rows[1].image,'');
});

test('site checker tries the second distinct detail and returns the verified page',async()=>{
  const js=readFileSync(new URL('../frontend/js/analytics-media.js',import.meta.url),'utf8');
  const source=js.slice(js.indexOf('  async function inspectPage('),js.indexOf('  async function inspectCandidate('));
  const visits=[];
  const inspect=runInNewContext('('+source+')',{anime:false,sameSiteURL:(v,b)=>new URL(v,b),checkLink:async u=>{
    visits.push(u.pathname);
    return {status:visits.length===2?'verified':'issue'};
  }});
  const page={querySelector:()=>null,querySelectorAll:q=>q==='a[href]'?
    ['/videos/1','/videos/1','/videos/2','/videos/3'].map(path=>({getAttribute:()=>path})):[]};
  const result=await inspect(page,new URL('https://example.org/'),'Example','video',new AbortController().signal);
  assert.deepEqual(visits,['/videos/1','/videos/2']);
  assert.equal(result.sample,'https://example.org/videos/2');
});
