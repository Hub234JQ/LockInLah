import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=file=>readFileSync(new URL('../frontend/'+file,import.meta.url),'utf8');
const chat=read('pages/ai/chat.js');
const submit=chat.slice(chat.indexOf('async function ask(spokenText)'),chat.indexOf('async function chatAnswer('));

test('automatic reading requires opt-in and a new completed reply in the same chat',async()=>{
  const heard=[],ctx={CHAT:{id:1,m:[]},CHATOPEN:true,CHV:{turn:0},SY:{},KEY:'k',ASKING:false,
    chatVoiceStop(){ctx.CHV.turn++},chvAuto:()=>ctx.auto,chvSpeak:text=>heard.push(text),
    chatAnswer:()=>ctx.CHAT.m.push({role:'assistant',content:'Hello',...ctx.flags})};
  runInNewContext(submit,ctx);
  await ctx.ask();
  ctx.auto=true;
  for(const flags of [{pending:true},{err:true},{wait:1}, {role:'user'}]){ctx.flags=flags;await ctx.ask()}
  ctx.flags={};
  await ctx.ask('Microphone');
  const pending=ctx.ask();ctx.chatVoiceStop();await pending;
  assert.deepEqual(heard,[]);
  await ctx.ask();
  assert.deepEqual(heard,['Hello']);
});

test('all help sentences reach playback in both languages',async()=>{
  const src=read('js/noema.js');
  const [,english,ja]=src.match(/say\('(Ask me several[^']+)', .*?, '(複数の質問[^']+)'/);
  const heard=[],ctx={CFG:{voice:true,rate:1,enEngine:'kokoro',jaEngine:'vox',voxDefault:{id:15}},S:{turn:0},V:{},
    window:{reviVox:{englishVoices:[{name:'Heart'}],playParts:async parts=>heard.push(...parts)}},
    mixEffects(){},voiceAccount:()=>'',applyVoicePreferences(){},$:()=>null,AbortController,canTalk:false};
  runInNewContext(src.slice(src.indexOf('const japanese ='),src.indexOf('/* ---------- Picture')),ctx);
  await ctx.window.reviSpeech.read(english);
  assert.equal(heard.join(' '),english);
  assert.equal(heard.length,3);
  ctx.CFG.narration='ja';heard.length=0;
  await ctx.window.reviSpeech.read(ja);
  assert.equal(heard.join(''),ja);
  assert.match(ja,/リマインダー.*リピート.*トピック/);
});

test('inline narration stays hidden while streaming and can play before the answer ends',()=>{
  const src=read('js/noema.js'),ctx={};
  runInNewContext(src.slice(src.indexOf('function splitReply('),src.indexOf('async function localJapanese')),ctx);
  const first='Good morning!',tag=' [日本語: おはようございます。]';
  for(let i=1;i<=tag.length;i++){
    const part=ctx.splitReply(first+tag.slice(0,i),false);
    assert.equal(part.text,first);
    assert.equal(part.pairs.length,Number(i===tag.length));
  }
  const full=ctx.splitReply(first+tag+' How are you? ［日本語：元気ですか？］ See [1].',true);
  assert.equal(full.text,'Good morning! How are you? See [1].');
  assert.equal(full.pairs[0].through,first.length);
  assert.equal(full.pairs[1].words,'元気ですか？');
  assert.equal(ctx.splitReply('Hello [JA: こんにちは] again',true).text,'Hello again');
  assert.equal(ctx.splitReply('Hello\n[JA] こんにちは。',true).text,'Hello');
  const code='~~~\n[日本語: サンプル]\n~~~'.replaceAll('~~~',String.fromCharCode(96).repeat(3));
  assert.equal(ctx.splitReply(code,true).text,code);
});

test('fallback translation starts speaking during generation and skips repeated chunks',async()=>{
  const src=read('js/noema.js'),events=[];
  const ctx={S:{turn:2},quickRead:null,AbortController,setTimeout,clearTimeout,
    japanese:()=>true,usingVox:()=>true,pickVoice:()=>true,speechEnabled:()=>true,
    setMode(){},spoken:t=>t,speak:async(_,turn,part)=>events.push(part),
    B:()=>({ask:async(_,opts)=>{
      opts.onText({text:'最初です。つ'});
      opts.onText({text:'最初です。つ'});
      await Promise.resolve();
      events.push('pending');
      return {text:'最初です。つぎです。'};
    }})};
  runInNewContext(src.slice(src.indexOf('async function narrate('),src.indexOf('function phrases(')),ctx);
  await ctx.narrate('First. Next.',2);
  assert.deepEqual(events,['最初です。','pending','つぎです。']);
});

test('text only keeps the current look, releases waiting text and disables automatic speech',()=>{
  const src=read('js/noema.js'),files=read('js/revi-files.js');
  const CFG={voice:true,textOnly:false,display:'anime'},label={},calls=[];
  const ctx={CFG,V:{root:{toggleAttribute(){}}},S:{woke:true,busy:true,mode:'speak',release:()=>calls.push('cancel')},
    $:()=>label,saveCfg(){},earOff(){},humOff(){},releaseReply:()=>calls.push('show'),setState(){},voiceNotice(){},
    muteIcon(){},humOn(){},earSoon(){},openMenu:(_,items)=>items,canTalk:true};
  label.focus=()=>{};
  runInNewContext(files.slice(files.indexOf('function openModeMenu'),files.indexOf('function openVisualMenu'))+
    src.slice(src.indexOf('function paintInputMode'),src.indexOf('function act(b)'))+
    src.slice(src.indexOf('const canSpeak ='),src.indexOf('const voxKey ='))+
    src.slice(src.indexOf('let quickRead='),src.indexOf('const spoken ='))+
    'this.available=()=>canSpeak()&&speechEnabled()',ctx);
  const menu=ctx.openModeMenu(null,'voice',{allowText:true,onSelect:id=>ctx.switchInputMode(id==='text')});
  menu.find(m=>m.id==='text').run();
  assert.equal(label.textContent,'Text only');
  assert.equal(ctx.available(),false);
  assert.equal(CFG.display,'anime');
  assert.deepEqual(calls,['show','cancel']);
  menu.find(m=>m.id==='voice').run();
  assert.equal(ctx.available(),true);
});

test('the first Japanese clause plays before completion and is never repeated',async()=>{
  const src=read('js/noema.js'),spoken=[];
  const ctx={S:{turn:1},speechEnabled:()=>true,canSpeak:()=>true,japanese:()=>true,
    usingVox:()=>true,setMode(){},speak:async(_,turn,words)=>spoken.push(words)};
  runInNewContext(src.slice(src.indexOf('function splitReply('),src.indexOf('function showAnswer(')),ctx);
  const readTurn=ctx.reader(1,true);
  const opening='勉強を始める前に、',rest='準備をしましょう。';
  const stream=async(raw,final=false)=>{
    const reply=ctx.splitReply('Get ready.\n[JA] '+raw,final);
    await readTurn(reply.text,final,reply.pairs);
  };
  await stream(opening);
  await stream(opening+'準');
  assert.deepEqual(spoken,[opening]);
  await stream(opening+rest);
  await stream(opening+rest,true);
  assert.deepEqual(spoken,[opening,rest]);
  assert.equal(ctx.splitReply('Great! [素晴らしい] See [1].',true).text,'Great! See [1].');
});

test('Send reads the chat composer and leaves a separate draft untouched',()=>{
  const src=read('js/noema.js'),draft={value:'Work in progress'},box={value:'My question'},sent=[];
  const ctx={S:{},$:selector=>selector==='.noe-bar textarea'?box:draft,grow(){},askNoema:q=>sent.push(q)};
  runInNewContext(src.match(/const sendBox = .*?; \};/)[0]+' sendBox();',ctx);
  assert.deepEqual(sent,['My question']);
  assert.equal(draft.value,'Work in progress');
  assert.equal(box.value,'');
});
