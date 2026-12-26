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
