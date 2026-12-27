import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../frontend/js/sg-news.js',import.meta.url),'utf8');
const url='https://www.straitstimes.com/singapore/example';
const image='https://cassette.sphdigital.com.sg/image/straitstimes/example?t=og';
function news(fetch) {
  const window={};
  let cache=JSON.stringify({version:2,at:Date.now(),l:[{t:'Story',u:url,at:Date.now()}]});
  const localStorage={getItem:()=>cache,setItem:(_,v)=>{cache=v}};
  runInNewContext(source,{window,URL,AbortSignal,TextDecoder,fetch,localStorage,setTimeout:()=>{}});
  return window.sgNews;
}

test('article photos use a single anonymous request and survive reopening the feed',async()=>{
  let calls=0;
  const api=news(async (u,options)=>{
    calls++;
    assert.equal(u,url);
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.equal(options.redirect,'error');
    return new Response(`<head><meta content="${image}" property="og:image"></head>`);
  });
  assert.deepEqual(await Promise.all([api.resolvePhoto(url),api.resolvePhoto(url)]),[image,image]);
  assert.equal((await api.get())[0].image,image);
  assert.equal(calls,1);
});

test('missing or untrusted images leave the story available',async()=>{
  let calls=0;
  const api=news(async()=>{
    calls++;
    if(calls===1) throw Error('Offline');
    return new Response('<meta property="og:image" content="https://cassette.sphdigital.com.sg.other.example/image/straitstimes/test">');
  });
  assert.equal(await api.resolvePhoto('https://other.example/singapore/example'),'');
  assert.equal(calls,0);
  assert.equal(await api.resolvePhoto(url),'');
  assert.equal(await api.resolvePhoto(url),'');
  assert.equal(calls,4); // each try reads the page, then asks the reader as a fallback
  assert.equal(api.saved()[0].u,url);
  assert.equal(api.saved()[0].image,'');
});
