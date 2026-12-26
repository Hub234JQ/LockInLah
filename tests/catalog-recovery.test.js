import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function part(file,from,to){
  const s=readFileSync(new URL('../frontend/'+file,import.meta.url),'utf8');
  const i=s.indexOf(from), j=s.indexOf(to,i);
  assert.ok(i>=0&&j>i);
  return s.slice(i,j);
}
function clock(){
  let now=10000;
  return {Date:{now:()=>now},setTimeout:(resolve,ms)=>{now+=ms; resolve();}};
}
const rhythm='pages/games/anime-rhythm.js';
function probe(search){
  return runInNewContext(part(rhythm,'let rhNextProbe','async function rhSearch')+
    part(rhythm,'async function rhProbeSong','async function rhStart')+';rhProbeSong',{
    ...clock(),window:{OfflineAudioContext:class{},AudioContext:class{}},
    kkClean:s=>s,kkSongName:s=>s.toLowerCase(),kkAnimeSearch:async()=>[],
    kkItunesSearch:search,KK_JUNK:/karaoke/,kkItunes:x=>x,kkVideoArtistMatches:(a,b)=>a===b,
    kkCredits:s=>s.split(' & '),rhPrepareTrack:async()=>({notes:[]})
  });
}
const song={title:'Example',artist:'Singer',cat:'Anime/J-Pop',dur:180};
test('Rhythm pauses on persistent outage and distinguishes a completed empty search',async()=>{
  let calls=0;
  const result=await probe(async()=>{calls++;throw Error('offline')})(song);
  assert.equal(calls,2);
  assert.equal(result.transient,true);
  assert.equal(result.status,'pending');
  assert.equal((await probe(async()=>[])(song)).status,'fail');
});
test('Rhythm recovers from a regional miss and accepts a shared credit',async()=>{
  const queries=[];
  const result=await probe(async(q,n,country)=>{
    queries.push([q,country]);
    return country==='jp'?[]:[{title:'Example',artist:'Singer & Guest',src:'fixture'}];
  })(song);
  assert.deepEqual(queries,[['Example Singer','jp'],['Example','us']]);
  assert.equal(result.status,'ready');
});
test('Channel check retries a bare handle and verifies new IDs only',async()=>{
  const ids=[],terms=[];
  const check=runInNewContext(part('pages/watch/link-player.js','function awYouTubeChannel','async function awVerifyImportedVideo')+
    part('pages/watch/link-player.js','async function awCheckCatalogLink','const awImportedWatchKey')+';awCheckCatalogLink',{
    mgProxy:()=> 'https://example.org',awYouTube:()=>null,
    fetch:async url=>{
      terms.push(new URL(url).searchParams.get('yt'));
      return Response.json(terms.length===1?[{id:'11111111111'}]:[{id:'11111111111'},{id:'22222222222'}]);
    },
    awVerifyImportedVideo:async(id,v,channel)=>{ids.push(id);return id==='22222222222'&&channel==='/@Example'?v:null}
  });
  const videos=await check(new URL('https://www.youtube.com/@Example'),new AbortController().signal);
  assert.deepEqual(terms,['@Example anime full episode','@Example']);
  assert.deepEqual(ids,['11111111111','22222222222']);
  assert.equal(videos[0].id,'22222222222');
});
const row={id:'11111111111',title:'Singer Example',len:'3:00'};
const timed={trackName:'Example',artistName:'Singer',duration:180,syncedLyrics:true};
function karaoke(handler){
  const source=part('js/ksing-analyzer.js','function norm(s)','function createMusicScanner');
  return runInNewContext(source+';probeSong',{...clock(),URLSearchParams,AbortSignal,mgProxy:()=> 'https://example.org',
    fetch:async url=>Response.json(handler(new URL(url)))})(song);
}
test('K-Sing rejects unrelated duration matches and retries a restricted embed',async()=>{
  const result=await karaoke(url=>{
    if(url.hostname==='example.org')return [{...row,title:'Another song',id:'33333333333'},row,{...row,id:'22222222222'}];
    if(url.hostname==='noembed.com')return url.search.includes(row.id)?{error:'embedding restricted'}:{title:row.title};
    return timed;
  });
  assert.equal(result.ytId,'22222222222');
  assert.equal(result.status,'ready');
});
test('K-Sing can recover synced metadata after a plain result',async()=>{
  const result=await karaoke(url=>{
    if(url.hostname==='example.org')return [row];
    if(url.hostname==='noembed.com')return {title:row.title};
    if(url.pathname==='/api/search')return url.searchParams.get('q')==='Example'?[timed]:[{...timed,syncedLyrics:false,plainLyrics:true}];
    return {};
  });
  assert.equal(result.lrcType,'synced');
});
test('K-Sing retries the original version after a large duration mismatch',async()=>{
  const result=await karaoke(url=>{
    if(url.hostname==='example.org')return url.searchParams.get('yt').endsWith('topic')?[{...row,id:'22222222222',len:'4:00'}]:[row];
    if(url.hostname==='noembed.com')return {title:row.title};
    return {...timed,duration:240};
  });
  assert.equal(result.delta,0);
  assert.equal(result.ytId,'22222222222');
});
test('a long rate limit pauses the scan before the second request',async()=>{
  let calls=0;
  const result=await probe(async()=>{calls++;throw Object.assign(Error(),{retryAfter:'90'})})(song);
  assert.equal(calls,1);
  assert.equal(result.transient,true);
});
test('a video metadata timeout never verifies a song',async()=>{
  const result=await karaoke(url=>{
    if(url.hostname==='example.org')return [row];
    if(url.hostname==='noembed.com')throw Error('timeout');
    return timed;
  });
  assert.equal(result.ytEmbedOk,false);
  assert.notEqual(result.status,'ready');
});
