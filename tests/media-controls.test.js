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

test('release lists use separate filters and page offsets',()=>{
  const params=getFunction('page.js','awAnimeListParams',{URLSearchParams});
  assert.equal(params('new','',0).get('sort'),'-startDate');
  assert.equal(params('upcoming','',0).get('filter[status]'),'upcoming');
  const all=params('all','Title',20);
  assert.equal(all.get('filter[text]'),'Title');
  assert.equal(all.get('page[offset]'),'20');
  assert.equal(all.has('filter[status]'),false);
});

test('chapter matching preserves non-Latin letters and skips unrelated first hits',()=>{
  const source=readFileSync(new URL('../frontend/pages/manga/library.js',import.meta.url),'utf8');
  const start=source.indexOf('function mgNormTitle('),end=source.indexOf('\n}',source.indexOf('function mgMatchingTitle('))+2;
  const match=runInNewContext(source.slice(start,end)+';mgMatchingTitle');
  const item={title:'星の旅',altTitle:'The Stars'};
  assert.equal(match(item,[{title:'星の山'}]),undefined);
  assert.equal(match(item,[{title:'星の山'},{title:'Ｔｈｅ Stars!'}]).title,'Ｔｈｅ Stars!');
  assert.equal(match({title:'!!!'},[{title:'???'}]),undefined);
});

test('late chapter results cannot replace a newer language or title',async()=>{
  const source=readFileSync(new URL('../frontend/pages/manga/library.js',import.meta.url),'utf8');
  const MG={cur:{mdId:'a'},lang:'en',sort:'asc',chapters:[]},queue=[];
  const load=runInNewContext(source.slice(source.indexOf('let mgChapterRequest='),source.indexOf('async function mgLoadWCChapters('))+
    source.slice(source.indexOf('async function mgLoadChapters('),source.indexOf('async function mgMatchOnDex('))+';mgLoadChapters',
    {MG,VIEW:'manga',mangaPage(){},mgApplySyncedProg(){},mgDexFetch:()=>new Promise((resolve,reject)=>queue.push({resolve,reject}))});
  const first=load();
  MG.lang='ja';
  const second=load();
  queue[0].reject(new Error('late failure'));
  await first;
  assert.equal(MG.chBusy,true);
  assert.equal(MG.chErr,'');
  queue[1].resolve({data:[{id:'new',attributes:{pages:2}}]});
  await second;
  assert.equal(MG.chapters[0].id,'new');
  const stale=load();
  MG.cur={mdId:'b'};
  queue[2].resolve({data:[]});
  await stale;
  assert.equal(MG.chapters[0].id,'new');
});

test('combined search keeps unique results when a source fails and ignores stale searches',async()=>{
  const form={},panel={},refresh={};
  let late,view;
  const create=getFunction('sources.js','awCombinedCatalog',{
    AbortController,AbortSignal,AW:{browseSource:'combined'},awBrowsePageActive:()=>true,
    bonusQuizOwner:()=>1,sourceDisplayLabel:(_type,_owner,_key,label)=>label,
    document:{getElementById:id=>id==='aw-browse-panel'?panel:form,querySelector:()=>refresh},
    AW_BROWSE_SOURCES:[['combined','All'],['a','A'],['b','B'],['c','C']],
    awProviderCatalogHTML:state=>{view=state;return ''},awCatalogCount:String,
    awCombinedRows:async(key,q)=>{
      if(key==='combined')throw Error();
      if(key==='b')throw Error();
      if(q==='first'&&key==='a')return new Promise(resolve=>{late=resolve});
      return [{url:q,title:q}];
    }
  });
  const provider=create();
  provider.render();provider.bind();
  const submit=value=>form.onsubmit({preventDefault(){},currentTarget:{elements:{query:{value}}}});
  submit('first');submit('second');
  late([{url:'stale'}]);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(provider.items().length,1);
  assert.equal(provider.card(0).url,'second');
  assert.equal(view.busy,false);
  assert.equal(view.error,'Unavailable · B');
});

test('saved video records keep only a matching source page',()=>{
  const awFrameSources={demo:{host:'example.org',path:'video'}};
  const awFrameLink=getFunction('sources.js','awFrameLink',{awFrameSources});
  const record=getFunction('library.js','awFavoriteRecord',{awFrameLink,awWebUrl:v=>new URL(v),awFavoriteSource:()=> 'demo',awFavoriteImage:()=>''});
  const item={url:'https://example.org/embed/123',title:'Demo',page:'https://example.org/video/123/demo/'};
  assert.equal(record(item).page,item.page);
  assert.equal(record({...item,page:'https://example.org/video/124/demo/'}).page,undefined);
});

test('player keeps only same-origin media paths and tries higher resolution first',()=>{
  const parse=getFunction('find-episodes.js','awDeclaredSources',{awWebUrl:value=>new URL(value)});
  const files=parse(`
    video_url:'https://example.org/get_file/a',video_url_text:'480p',
    video_alt_url:'https://example.org/get_file/b',video_alt_url_text:'1080p',
    video_alt_url2:'https://another.example/get_file/c',
    video_alt_url3:'https://example.org/other/d',
    video_alt_url4:'https://user@example.org/get_file/e'
  `,'https://example.org');
  assert.deepEqual(Array.from(files,file=>file.height),[1080,480]);
});

test('converter accepts a single video from common URL forms and rejects playlist-only links',()=>{
  const parse=getFunction('basics.js','awYouTube',{awWebUrl:value=>new URL(value)});
  for(const prefix of ['https://www.youtube.com/watch?v=','https://youtu.be/','https://youtube.com/shorts/']){
    assert.equal(parse(prefix+'abcdefghijk')?.id,'abcdefghijk');
  }
  assert.ok(!parse('https://www.youtube.com/playlist?list=abcdefghijk')?.id);
  assert.equal(parse('https://example.org/watch?v=abcdefghijk'),null);
});

test('release details distinguish original creator from director and leave unknown totals empty',()=>{
  const facts=getFunction('page.js','awListFacts',{});
  const person=(id,name)=>({type:'people',id,attributes:{name}});
  const role=(id,role)=>({type:'mediaStaff',attributes:{role},relationships:{person:{data:{id}}}});
  const values=Object.fromEntries(facts({startDate:'2027-04-03'},[
    person('1','A'),person('2','B'),role('1','Original Creator'),role('2','Director, Script'),role('1','Sound Director')
  ]));
  assert.equal(values['Original creator'],'A');
  assert.equal(values.Director,'B');
  assert.equal(values.Season,'Spring 2027');
  assert.equal(values['Total episodes'],undefined);
  assert.equal(Object.fromEntries(facts({})).Season,'');
});

test('cover failures use alternate sizes and retain a readable placeholder',()=>{
  const cover=getFunction('page.js','awListCover',{Image:class {}});
  const holder={append(img){this.img=img;img.remove=()=>{this.img=null}}};
  const base='https://media.kitsu.app/anime/';
  cover(holder,{posterImage:{small:base+'a',medium:base+'b',large:'https://example.org/c'}},false);
  assert.equal(holder.img.loading,'lazy');
  holder.img.onerror();
  assert.equal(holder.img.src,base+'b');
  holder.img.onerror();
  assert.equal(holder.img,null);
  assert.equal(holder.textContent,'Cover unavailable');
});

test('anime premiere dates show day, short month and year in UTC',()=>{
  const render=getFunction('page.js','awReleaseDate',{});
  assert.equal(render('2026-12-31'),'31 Dec 2026');
  assert.equal(render(null),'');
  assert.equal(render('invalid'),'');
});

test('supplementary credits fill gaps without overwriting existing values',()=>{
  const fill=getFunction('page.js','awSupplement',{});
  const info=fill({episodeCount:12,creator:'A'},{id:1,infobox:[{key:'原作',value:'B'},{key:'导演',value:'C'}],total_episodes:13});
  assert.equal(info.creator,'A');
  assert.equal(info.director,'C');
  assert.equal(info.episodeCount,12);
  assert.equal(fill({},{eps:0}).episodeCount,null);
});

test('original-only catalog posters accept the exact media host',()=>{
  const cover=getFunction('page.js','awListCover',{Image:class{remove(){}}});
  const holder={append(img){this.img=img}};
  const url='https://kitsu-production-media.s3.us-west-002.backblazeb2.com/anime/poster_image/demo.jpg';
  cover(holder,{posterImage:{original:url}},true);
  assert.equal(holder.img.src,url);
  const invalid={};
  cover(invalid,{posterImage:{original:url.replace('.com/','.com.example.org/')}},false);
  assert.equal(invalid.img,undefined);
});

test('credit labels preserve native spellings and use only matching romanizations',()=>{
  const label=getFunction('page.js','awCreditLabel',{});
  assert.equal(label('なるき（講談社「別冊フレンド」連載）',{なるき:'Naruki'}),'Naruki (なるき)');
  assert.equal(label('星野 真',{星野真:'Makoto Hoshino'}),'Makoto Hoshino (星野 真)');
  assert.equal(label('星野真'),'星野真');
  assert.equal(label('Naruki (なるき)'),'Naruki (なるき)');
  assert.equal(getFunction('page.js','awReleaseDate',{})('2027-04'),'April 2027');
});

test('missing staff can be recovered by role without promoting episode or sound directors',()=>{
  const roles=getFunction('page.js','awStaffRoles',{});
  const staff=roles([
    {role:'Sound Director',name:{full:'Audio'}},
    {role:'Episode Director',name:{full:'Episode'}},
    {role:'Original Creator',name:{full:'Writer'}},
    {role:'Director, Script',name:{native:'星野真',full:'Makoto Hoshino'}}
  ]);
  assert.equal(staff.creator,'Writer');
  assert.equal(staff.director,'星野真');
  assert.equal(staff.names['星野真'],'Makoto Hoshino');
});

test('p4 sorts native files and rejects untrusted or malformed sources',()=>{
  const parse=getFunction('find-episodes.js','awP4Sources',{URL});
  const host='cdne-mobile.youjizz.com';
  const list=['//'+host+'/videos/a.mp4?x=1','https://'+host+'/videos/b.mp4',
    '//'+host+'.example.org/videos/c.mp4','http://'+host+'/videos/d.mp4',
    '//user@'+host+'/videos/e.mp4','//'+host+'/videos/f.m3u8'];
  const files=parse(JSON.stringify(list.map((filename,i)=>({quality:i?'720':'240',filename}))));
  assert.deepEqual(Array.from(files,f=>f.url),[list[1],'https:'+list[0]]);
  assert.equal(parse('[{"quality":"720","filename":bad}]').length,0);
});

test('p4 uses paginated search and browse paths',()=>{
  const path=getFunction('sources.js','awP4Path',{});
  assert.equal(path(''),'/');
  assert.equal(path('',2),'/most-popular/2.html');
  assert.equal(path('Test & Video',3),'/search/test-video-3.html');
});

test('direct quality shows the active resolution and resets for adaptive playback',()=>{
  const set=getFunction('playback.js','awSetStreamQualities',{});
  const state={},files=[{height:360},{height:720},{height:360},{height:0}];
  set(state,files,()=>{},files[0]);
  assert.equal(state.selectedQuality,360);
  assert.equal(state.directQuality,true);
  assert.deepEqual(Array.from(state.qualities,v=>v.height),[720,360]);
  set(state,files,()=>{});
  assert.equal(state.directQuality,false);
  assert.equal(state.selectedQuality,'');
});

test('episode delimiters distinguish separators from negative numbers',()=>{
  const episode=getFunction('find-episodes.js','awSeriesEpisode',{});
  for(const title of ['Title_ep_8','Title Ep-8','Title Episode - 8'])assert.equal(episode(title).number,8);
  assert.equal(episode('Title Episode -1'),null);
});
test('media links reject credentials, public downgrades and empty relative paths',()=>{
  const ctx={URL,location:{protocol:'http:'}};
  ctx.awWebUrl=getFunction('basics.js','awWebUrl',ctx);
  const download=getFunction('downloads.js','awDownloadUrl',ctx);
  assert.equal(download('http://example.org/file'),'');
  assert.equal(download('http://localhost/file'),'http://localhost/file');
  assert.equal(download('https://example.org/file'),'https://example.org/file');
  const media=getFunction('downloads.js','awHentaiCityMediaUrl',ctx);
  for(const value of ['',null,undefined,'  '])assert.equal(media(value,'https://hls.hentaicity.com/'),null);
  const embed=getFunction('sources.js','awOfficialEmbed',{awFrameLink:()=>null,AW_EPORNER:'https://www.eporner.com/'});
  assert.equal(embed(new URL('https://user:pass@www.eporner.com/embed/abcde')),null);
  assert.equal(embed(new URL('https://eporner.com/embed/abcde')).src,'https://www.eporner.com/embed/abcde/');
});

test('failed episode lookups allow a retry and successful empty results stay cached',async()=>{
  const src=readFileSync(new URL('../frontend/pages/watch/find-episodes.js',import.meta.url),'utf8');
  let attempts=0;
  const find=runInNewContext(src.slice(src.indexOf('const awP1EpisodeSearches='),src.indexOf("app.addEventListener('change'"))+'\nawFindP1Episodes',{
    URL,URLSearchParams,AbortSignal,AW_EPORNER:'https://example.org/',awBrowseSelection:()=>({}),
    awWatchEpisode:()=>({key:'test',name:'Test'}),awLinkPageActive:()=>false,
    fetch:async()=>({ok:++attempts>1,json:async()=>({videos:[]})})
  });
  await find();await find();await find();
  assert.equal(attempts,2);
});

test('restricted playback cannot fall back to an embed outside an owned player',()=>{
  for(const active of [false,true]){
    const AW={},home='https://example.org/';
    const play=getFunction('find-episodes.js','awPlayVideoInput',{
      AW,AW_HENTAICITY_HOME:home,awLinkPageActive:()=>active,bonusQuizOwner:()=>null,
      awClearParkedEpisode(){},awBrowseSelection:()=>null,awYouTube(){},awWebUrl(){},
      awOfficialEmbed:()=>({src:home+'embed/test'}),awResetPlayback(){},awRedrawPlayback(){}
    });
    play('test');
    assert.ok(AW.playErr);
    assert.equal(AW.streamUrl,undefined);
  }
});
