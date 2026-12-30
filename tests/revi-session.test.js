import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
const wholePage=createRequire(import.meta.url)('./whole-page.cjs'); // the page's code, with pages that load later put back

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const window = {};
for (const file of ['frontend/js/revi-models.js','frontend/js/revi-session.js']) runInNewContext(read(file),{window});
const {plan,explicit} = window.reviSession;

test('temporary requests leave ordinary arithmetic alone',()=>{
  assert.ok(explicit.test('18+'));
  assert.ok(explicit.test('18 plus'));
  assert.ok(!explicit.test('Calculate 18 + 20'));
  assert.ok(!explicit.test('18 plus 20'));
});
test('general temporary questions stay away from the catalogue',()=>{
  const request=plan('Which weekly picks do you recommend?',null,'',false);
  assert.equal(request.rank,'');
  assert.equal(request.size,12);
  assert.equal(request.useModel,true);
  assert.equal(plan('Hi',null,'',false).size,4);
});
test('chart and explanation routes preserve follow-up context',()=>{
  const previous={kind:'general'};
  const weekly=plan('Weekly picks',previous,'',true);
  assert.equal(weekly.kind,'general-weekly');
  const next=plan('Show the second',previous,'',true);
  assert.equal(next.rank,'previous');
  assert.equal(next.position,1);
  assert.equal(next.useModel,false);
  const request=plan('Recommend the top 5 animated titles with images',previous,'',true);
  assert.equal(request.position,null);
  assert.equal(request.kind,'videos');
  assert.equal(request.size,12);
  assert.equal(request.useModel,true);
});
test('temporary bridge requires local-only routing even if cloud is selected',async()=>{
  const html=wholePage();
  const factory=html.slice(html.indexOf('function reviSessionProvider('),html.indexOf('window.aiBridge='));
  const provider=runInNewContext(factory+';reviSessionProvider()',{
    FEAT:{ai:true},provNow:()=> 'openrouter',
    makeLocalFirst:localOnly=>{
      assert.equal(localOnly,true);
      return async (_,o)=>{assert.equal(o.cache,false);assert.equal(o.reviSize,12);throw Error('offline')};
    }
  });
  await assert.rejects(provider.ask([],null,12),/offline/);
});

const {browse,firstPage}=window.reviSession;
const page=firstPage({items:Array.from({length:8},(_,i)=>({
  title:['Blue sky','Green field','Blue moon','Silver moon','Blue sky morning'][i]||'Night',
  seconds:i===2?undefined:80-i,views:i*2,href:'https://example.org/'+i
})),note:'Source order'},'videos');

test('browse a chart in groups and open only entries on the current page',()=>{
  assert.equal(page.items.length,5);
  const next=browse('Show more',page).result;
  assert.equal(next.items.length,3);
  assert.equal(browse('open the second one',next).open.href,'https://example.org/6');
  assert.equal(browse('open 4',next).open,undefined);
  assert.equal(browse('show more',next).result,undefined);
  assert.equal(browse('previous results',next).result.items[0],page.items[0]);
  assert.equal(browse('open https://example.org/',page),null);
});
test('local preference sorting preserves original order and excludes missing durations',()=>{
  const short=browse('shorter ones',page).result;
  assert.equal(short.pool.length,7);
  assert.equal(short.items[0].seconds,73);
  assert.equal(browse('most viewed',page).result.items[0].views,14);
  assert.equal(browse('longer picks',page).result.items[0].seconds,80);
  const related=browse('More like the first one',page).result;
  assert.equal(related.items[0].title,'Blue sky morning');
  assert.equal(related.items.length,2);
  assert.equal(browse('original order',related).result.items[0].title,'Blue sky');
  assert.equal(page.pool.length,8);
});

test('cards default on and text-only stays in effect through navigation',()=>{
  const {showCards,plan}=window.reviSession;
  assert.equal(showCards('Most watched'),true);
  assert.equal(showCards('Shorter ones'),true);
  const hidden=showCards('Hide images');
  assert.equal(hidden,false);
  assert.equal(showCards('Show more',hidden),false);
  assert.equal(showCards('Show images',hidden),true);
  assert.equal(plan('Text only',page,'',true).rank,'previous');
  assert.equal(plan('Which one?',page,'',true).rank,'');
});

test('suggestions reflect pagination and sorting',()=>{
  const {nextStep,browse}=window.reviSession;
  assert.ok(nextStep(page).choices.includes('Show more'));
  assert.ok(nextStep(browse('show more',page).result).choices.includes('Previous results'));
  assert.ok(nextStep(browse('shorter ones',page).result).choices.includes('Original order'));
  assert.ok(nextStep(null).question.endsWith('?'));
});

test('direct video requests go to the catalogue while questions stay conversational',()=>{
  for(const q of ['Can you show me video of 18+ content?', 'Find me 18+ clips']){
    const route=plan(q,null,'',true);
    assert.equal(route.kind,'general');
    assert.equal(route.useModel,false);
  }
  assert.equal(plan('How do video ratings work for 18+?',null,'',true).useModel,true);
});

test('animation results need positive evidence and exclude mixed formats',()=>{
  const mixed=runInNewContext(wholePage().match(/const AW_P1_MIXED_FORMAT=(.+);/)[1]);
  const match=(title,keywords)=>window.reviSession.animationMatch({title,keywords},mixed);
  assert.equal(match('Anime episode 1','2d'),true);
  assert.equal(match('Untitled','anime'),false);
  assert.equal(match('Anime live action','animation'),false);
  assert.equal(match('Anime cosplay','2d'),false);
  assert.equal(match('Unrelated listing',''),false);
});
test('vague requests ask before navigating and accept numbered choices',()=>{
  const {clarifyRequest,browse}=window.reviSession;
  const prompt=clarifyRequest('show more stuff',page);
  assert.ok(prompt.question.endsWith('?'));
  const {answer}=clarifyRequest('the first one',page,prompt.choices);
  assert.equal(browse(answer,page).result.offset,5);
  assert.equal(clarifyRequest('show more',page),null);
  assert.equal(clarifyRequest('similar picks',page).keep,true);
});
test('play and open select the same embedded result',()=>{
  const chart=firstPage({items:[{}, {embed:'https://example.org/embed/abcde/'}]},'videos');
  assert.equal(browse('Play the second one',chart).open,chart.items[1]);
  assert.equal(browse('open number 2',chart).open,chart.items[1]);
});

test('save requests require an exact title or a numbered selection',()=>{
  const {libraryRequest}=window.reviSession;
  assert.equal(libraryRequest('save to library for Blue sky',page).item,page.items[0]);
  assert.equal(libraryRequest('save the second one',page).item,page.items[1]);
  assert.equal(libraryRequest('save to library for Blue',page).item,undefined);
  assert.equal(libraryRequest('save to library for Night',page).item,undefined);
  assert.equal(libraryRequest('save to library for Unknown').item,undefined);
  assert.equal(libraryRequest('What is a library?',page),null);
});

test('account transaction must complete and the Library search must see the saved row',async()=>{
  const html=wholePage();
  const fn = name => {
    const start=html.indexOf('function '+name+'(');
    assert.ok(start>=0);
    return html.slice(start,html.indexOf('\n}',start)+2);
  };
  let remote={}, fail=false, cache=true;
  const db=new Map();
  const SY={user:{uid:'user'},db:{},fs:{
    doc:()=>({}),onSnapshot:()=>()=>{},
    runTransaction:async(_,work)=>{
      if(fail)throw Error('offline');
      return work({get:async()=>({data:()=>remote}),set:(_,v)=>{remote=v}});
    }
  }};
  const prefix=html.match(/const AW_EPORNER='[^']+';/)[0];
  const source=prefix+'let awFavoriteSync;const awFrameLink=()=>null;'+['awOfficialEmbed','awFavoriteRows','awFavoriteSource','awFavoriteRecord','awFavorites','awWatchFavoriteSync','awVisibleLibraryRows'].map(fn).join('\n')+'\nasync '+fn('reviSaveVideo')+';({reviSaveVideo,awFavorites,awVisibleLibraryRows})';
  const api=runInNewContext(source,{SY,AW_HENTAICITY_HOME:'https://example.org/',bonusQuizOwner:()=>SY.user.uid,awWebUrl:x=>new URL(x),
    awCloudVideoUrl:()=>'',awFavoriteImage:()=>'',awStopFavoriteSync:()=>{},awRefreshFavorites:()=>{},
    awLibraryFolders:()=>new Map(),awApplyFolderChange:()=>null,awAnimeLibraryTree:()=>{},
    awFavoriteKey:x=>x,awLibraryFolderCache:()=>({}),AW:{smartLibraryQuery:'sample'},
    ls:{get:(k,v)=>db.get(k)??v,set:(k,v)=>{if(cache)db.set(k,v)},del:k=>db.delete(k)}});
  const item={title:'Sample title',embed:prefix.split("'")[1]+'embed/abcde/'};
  fail=true;
  assert.equal(await api.reviSaveVideo(item),'unknown');
  fail=false;cache=false;
  assert.equal(await api.reviSaveVideo(item),'unknown');
  cache=true;
  assert.equal(await api.reviSaveVideo(item),'verified');
  assert.equal(api.awVisibleLibraryRows(api.awFavorites(),'')[0].title,item.title);
  assert.equal(remote.rows.length,1);
  SY.user.uid='';
  assert.equal(await api.reviSaveVideo(item),'account');
});

test('targeted searches keep keywords and discard unrelated rows',async()=>{
  const env={window:{},URL,URLSearchParams,AbortSignal,fetch:async url=>{
    assert.equal(url.searchParams.get('query'),'Night Sky');
    return {ok:true,json:async()=>({videos:[{id:'abc123',title:'Night Sky'},{id:'def456',title:'Daylight'}]})};
  }};
  runInNewContext(read('frontend/js/revi-session.js'),env);
  const api=env.window.reviSession;
  const query=api.searchRequest('Search adult videos for Night Sky');
  assert.equal(query.terms,'Night Sky');
  assert.equal(query.kind,'general');
  assert.equal(api.searchRequest('Find adult anime videos for Night Sky').kind,'videos');
  assert.equal(api.searchRequest('Find Night Sky'),null);
  assert.equal(api.searchRequest('Show more', {kind:'videos'}),null);
  const chart=await api.ranking(query.kind,new AbortController().signal,{base:'https://example.org/',image:()=>''},query.terms);
  assert.equal(chart.items.length,1);
  assert.equal(chart.items[0].title,'Night Sky');
});
test('downloads select only a clear result and never substitute library saves',()=>{
  const api=window.reviSession,items=[{title:'First light'},{title:'Night sky'}];
  const chart={items,pool:items};
  assert.equal(api.downloadRequest('Download video 2',chart).item,items[1]);
  assert.equal(api.downloadRequest('Download the second video',chart).item,items[1]);
  assert.equal(api.downloadRequest('Download',chart).item,undefined);
  assert.equal(api.downloadRequest('Download it',{items:[items[0]]}).item,items[0]);
  assert.equal(api.downloadRequest('Save the first one',chart),null);
});

test('private speech respects the selected voice and language',async()=>{
  const source=read('frontend/js/noema.js'),calls=[],notes=[];
  const list=[{name:'Other',lang:'en-US',localService:true},{name:'Preferred',lang:'ja-JP',localService:true}];
  const ctx={S:{session:{},turn:1},CFG:{voice:true,narration:'ja',jaVoice:'Preferred'},canTalk:true,synth:{getVoices:()=>list},
    phrases:text=>[text],voiceNotice:s=>notes.push(s),playPhrase:async(t,v)=>{calls.push(v.name)}};
  runInNewContext(source.slice(source.indexOf('const japanese ='),source.indexOf('const spoken ='))+
    source.slice(source.indexOf('async function speak(text'),source.indexOf('/* ---------- Picture')),ctx);
  await ctx.speak('test',1,'テスト');
  await ctx.speak('test',1,'');
  assert.match(notes.at(-1),/translation/);
  ctx.CFG.jaVoice='Unavailable';
  await ctx.speak('test',1,'テスト');
  assert.match(notes.at(-1),/unavailable/);
  assert.deepEqual(calls,['Preferred']);
});
test('short searches drop articles but retain title words',()=>{
  const api=window.reviSession;
  for(const q of ['Show me an adult video','Find some adult videos','Adult videos']){
    assert.equal(api.searchRequest(q).terms,'');
  }
  assert.equal(api.searchRequest('Search adult videos for A Quiet Night').terms,'A Quiet Night');
  assert.equal(api.searchRequest('Show me an adult anime video').kind,'videos');
});
test('playback follow-ups resolve the selected card only on the current page',()=>{
  const api=window.reviSession;
  const items=[{title:'First',embed:'a'},{title:'Second',embed:'b'}],chart={items,pool:items,offset:0};
  const current=api.browse('play video 2',chart).open;
  assert.equal(current,items[1]);
  assert.equal(api.downloadRequest('download it',chart,current).item,current);
  assert.equal(api.downloadRequest('download it',chart,{title:'Earlier',embed:'x'}).item,undefined);
  assert.equal(api.downloadRequest('download the first one',chart,current).item,items[0]);
});

test('site questions stay separate from searches and unrelated hosts',async()=>{
  const window={};
  runInNewContext(read('frontend/js/revi-session.js'),{window,URL});
  const {searchRequest,ranking}=window.reviSession;
  const site=searchRequest('find videos',{kind:'site'});
  assert.equal(site.kind,'site');
  const info=await ranking('site-info',new AbortController().signal,{});
  const host=info.label.split(' ')[0];
  assert.equal(searchRequest('whats '+host).kind,'site-info');
  assert.equal(searchRequest('what in '+host+'?').kind,'site-info');
  assert.equal(searchRequest('show me videos in '+host).terms,'');
  assert.equal(searchRequest('search for sunrise on '+host).terms,'sunrise');
  assert.equal(searchRequest('show videos on '+host+'.example.org').kind,'unknown');
  assert.equal(searchRequest('show videos',{kind:'site'}).kind,'site');
});

test('Japanese presets use installed voices and leave ordinary narration unchanged',async()=>{
  const src=read('frontend/js/noema.js'),spoken=[],notes=[];
  const voices=[{lang:'en-US',name:'Default',localService:true},{lang:'ja-JP',name:'Network',localService:false},{lang:'ja-JP',name:'Local',localService:true}];
  const ctx={S:{turn:1,session:{catalogue:true}},CFG:{voice:true,rate:1,narration:'ja',jaVoice:'Network'},
    canTalk:true,window:{},V:{},mixEffects(){},setTimeout,clearTimeout,
    SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
    synth:{getVoices:()=>voices,speak:u=>{spoken.push(u);u.onend()}},
    phrases:t=>[t],voiceNotice:s=>notes.push(s),missingVoice:'Install Japanese'};
  runInNewContext(src.slice(src.indexOf('const japanese ='),src.indexOf('const spoken ='))+
    src.slice(src.indexOf('function playPhrase('),src.indexOf('/* ---------- Picture'))+
    'this.isJa=japanese;this.sample=()=>speak("Hello",1,style().sample);',ctx);
  for(const key of ['anime','host','warm','bright','neutral']){
    ctx.CFG.sessionStyle=key;
    await ctx.sample();
  }
  assert.equal(new Set(spoken.map(u=>u.pitch)).size,5);
  assert.ok(spoken.every(u=>u.lang==='ja-JP'&&u.voice.name==='Local'));
  assert.ok(spoken[2].rate<spoken[1].rate);
  voices.pop();
  await ctx.sample();
  assert.equal(notes.at(-1),'Install Japanese');
  assert.equal(spoken.length,5);
  ctx.CFG.sessionLanguage='en';
  assert.equal(ctx.isJa(),true);
  ctx.CFG.narration='en';
  ctx.CFG.sessionLanguage='ja';
  assert.equal(ctx.isJa(),false);
  ctx.S.session.catalogue=false;
  assert.equal(ctx.isJa(),false);
  ctx.S.session=null;
  assert.equal(ctx.isJa(),false);
});

test('voice style shows for Japanese only and remembers the selection across chat modes',()=>{
  const src=read('frontend/js/noema.js'),box={};
  const ctx={window:{},S:{},CFG:{},canTalk:true,synth:{getVoices:()=>[]},missingVoice:'Install Japanese',
    $:id=>id==='#noe-voices'?box:null};
  runInNewContext(src.slice(src.indexOf('const voiceAccount='),src.indexOf('const spoken ='))+
    src.slice(src.indexOf('function refreshVoices()'),src.indexOf("synth?.addEventListener?.('voiceschanged', refreshVoices)")),ctx);
  ctx.CFG.narration='ja';ctx.refreshVoices();
  assert.match(box.innerHTML,/id="noe-style"/);
  ctx.CFG.narration='en';ctx.refreshVoices();
  assert.doesNotMatch(box.innerHTML,/id="noe-style"/); // for English the preset changes nothing you can hear
  ctx.CFG.sessionStyle='warm';
  for(const session of [null,{}, {catalogue:true}]){
    ctx.S.session=session;
    for(const lang of ['ja']){
      ctx.CFG.narration=ctx.CFG.sessionLanguage=lang;
      ctx.refreshVoices();
      assert.match(box.innerHTML,/id="noe-style".*value="warm" selected/);
    }
  }
});

test('Revi modes and voice visuals have independent choices',()=>{
  const src=read('frontend/js/revi-files.js');
  const ctx={root:{reviAnime:{}},openMenu:(_,items)=>items};
  runInNewContext(src.slice(src.indexOf('function openModeMenu'),src.indexOf('const FOLDER_EDIT_VERB')),ctx);
  for(const current of ['ask','voice','chat']){
    let selected;
    const menu=ctx.openModeMenu(null,current,{onSelect:id=>selected=id});
    assert.deepEqual(Array.from(menu,it=>it.label),['Web Search','Voice','Quick chat']);
    assert.deepEqual(Array.from(menu.filter(it=>it.checked),it=>it.id),[current]);
    menu[1].run();
    assert.equal(selected,'voice');
  }
  let visual;
  const views=ctx.openVisualMenu(null,'classic',id=>visual=id);
  assert.deepEqual(Array.from(views,it=>it.label),['Crystal','Cinematic','Anime','3D VRM','2D VRM']);
  assert.ok(views[0].checked);
  views[2].run();
  assert.equal(visual,'anime');
  views[3].run();
  assert.equal(visual,'vrm');
  views[4].run();
  assert.equal(visual,'vrm2d');
});

test('speaker choices persist by style and private replies use installed voices',()=>{
  const src=read('frontend/js/noema.js');
  const voices=['A','B','C'].map((name,i)=>({name,lang:'ja-JP',localService:i!==2}));
  const ctx={CFG:{narration:'ja'},S:{},canTalk:true,synth:{getVoices:()=>voices}};
  runInNewContext(src.slice(src.indexOf('const japanese ='),src.indexOf('const spoken ='))+
    'this.choose=name=>CFG[voiceKey()]=name;',ctx);
  ctx.choose('A');
  ctx.CFG.sessionStyle='host';
  assert.equal(ctx.pickVoice().name,'B');
  ctx.choose('C');
  ctx.CFG.sessionStyle='anime';
  assert.equal(ctx.pickVoice().name,'A');
  ctx.CFG.sessionStyle='host';
  assert.equal(ctx.pickVoice().name,'C');
  ctx.S.session={catalogue:true};
  assert.equal(ctx.pickVoice(),null); // Never substitute a different speaker for a network-only selection.
  ctx.choose("B");
  assert.equal(ctx.pickVoice().name,"B");
  ctx.S.session.catalogue=false;
  assert.equal(ctx.pickVoice().name,"B");
});

test('unfinished speech tags are hidden, ordinary brackets are preserved',()=>{
  const src=read('frontend/js/noema.js'),ctx={};
  runInNewContext(src.slice(src.indexOf('function splitReply('),src.indexOf('async function localJapanese')),ctx);
  for(const suffix of [' [',' [J',' [JA',' [JA]'])assert.equal(ctx.splitReply('Done.'+suffix,true).text,'Done.');
  assert.equal(ctx.splitReply('See [1].',true).text,'See [1].');
});

test('local narration starts before the final translation and skips repeated text',async()=>{
  const src=read('frontend/js/noema.js'),calls=[];
  const ctx={CFG:{voice:true},S:{session:{},turn:1},japanese:()=>true,style:()=>({tone:'calm'}),
    pickVoice:()=>true,setMode(){},speak:async(_,turn,line)=>calls.push(line),
    B:()=>({sessionProvider:()=>({ask:async(messages,signal,size,emit)=>{
      emit({text:'こんにちは。つ'});
      await Promise.resolve();
      calls.push('pending');
      emit({text:'こんにちは。つぎ'});
      return {text:'こんにちは。つぎです。'};
    }})})};
  runInNewContext(src.slice(src.indexOf('async function localJapanese'),src.indexOf('function reader(')),ctx);
  await ctx.localJapanese('Hello. Next.',1);
  assert.deepEqual(calls,['こんにちは。','pending','つぎです。']);
  ctx.S.turn=2;
  await ctx.localJapanese('Hello. Next.',1);
  assert.deepEqual(calls,['こんにちは。','pending','つぎです。','pending']);
});

test('warmup keeps an already loaded compatible model and respects manual selection',async()=>{
  const src=read('frontend/pages/ai/laptop-ai.js');
  for(const [auto,ready,expected] of [[true,[4],[]],[true,[],[12]],[false,[4],[12]],[false,[12],[]]]){
    const calls=[],reviModels={size:id=>id};
    const ctx={FEAT:{ai:true},provNow:()=>'lmstudio',PROVS:{lmstudio:{mkey:'active'}},
      ls:{get:k=>k==='active'?12:auto},window:{reviModels},reviModels,AbortSignal,lmsReady:async()=>ready,
      lmsFetch:async(_,opts)=>{calls.push(JSON.parse(opts.body).model);return {ok:true}}};
    runInNewContext(src.slice(src.indexOf('let LMS_WARM'),src.indexOf("window.addEventListener('ai-server'",src.indexOf('let LMS_WARM'))),ctx);
    await ctx.lmsWarm();
    assert.deepEqual(calls,expected);
  }
});

test('the spoken introduction names Revi without needing a network request',async()=>{
  const window={aiFacts:{sum:()=>null}};
  runInNewContext(read('frontend/js/revi-live.js'),{window});
  for(const q of ['Who are you?','Introduce yourself']){
    const answer=await window.reviLive.find(q,[]);
    assert.match(answer.ja,/レヴィ/);
    assert.ok(answer.ja.length>30);
    assert.match(answer.a,/Revi/);
  }
});

test('ordinary illustration requests and corrections bypass prior lookup context',()=>{
  const previous={kind:'videos',items:[{label:'Old result'}]};
  for (const input of ['show me anime','show me an anime image','Anime, not adult content','anime instead of NSFW','show another anime picture']) {
    assert.equal(window.reviSession.animeRequest(input)?.simple,true);
    assert.equal(window.reviSession.searchRequest(input,previous),null);
    assert.ok(!plan(input,previous,'',true).rank);
  }
  assert.equal(window.reviSession.animeRequest('What is anime?').simple,false);
  assert.equal(window.reviSession.animeRequest('find a recipe'),null);
});
test('result descriptions retain the source, order and position in both languages',()=>{
  const src=read('frontend/js/noema.js'),ctx={};
  runInNewContext(src.slice(src.indexOf('function resultReply('),src.indexOf('async function sessionReply(')),ctx);
  const chart={note:'Order',items:[]};
  const [text,ja]=ctx.resultReply(chart,'videos','videos','',null,true);
  assert.match(text,/most popular/);
  assert.match(ja,/最も人気/);
  assert.match(ja,/ピー・ワン/);
  assert.match(ctx.resultReply(chart,'weekly','weekly','',null,true)[1],/今週/);
  assert.match(ctx.resultReply(chart,'','previous','',2,true)[1],/3番/);
  assert.match(ctx.sessionJapanese('Here are the next results.'),/次/);
});
test('voice preferences transfer only for the same signed-in account',()=>{
  const src=read('frontend/js/noema.js'),record=new Map();
  const ctx={window:{SY:{user:{uid:'one'}},reviVox:{englishVoices:[{name:'Emma'}]}},
    CFG:{ear:true,voice:false,earName:'Private',narration:'ja',jaEngine:'vox',sessionStyle:'warm',rate:1,
      englishSpeaker_warm:'Emma',vox_warm:{name:'Test',credit:'Example',id:15,unrelated:'omit'}},
    store:(k,v)=>record.set(k,v),load:k=>record.get(k)};
  runInNewContext(src.slice(src.indexOf('const VOICE_PREFS'),src.indexOf("window.addEventListener('lil-sync-draw'"))+
    src.slice(src.indexOf('const voiceAccount='),src.indexOf('const japanese =')),ctx);
  ctx.saveVoicePreferences();
  ctx.CFG={};
  ctx.window.SY.user.uid='two';
  ctx.applyVoicePreferences();
  assert.equal(ctx.CFG.narration,undefined);
  ctx.window.SY.user.uid='one';
  ctx.applyVoicePreferences();
  assert.equal(ctx.CFG.vox_warm.id,15);
  assert.equal(ctx.CFG.englishSpeaker_warm,'Emma');
  assert.equal(ctx.CFG.vox_warm.unrelated,undefined);
  assert.equal(ctx.CFG.earName,undefined);
  assert.equal(ctx.CFG.voice,undefined);
});
test('reply waits for audio once per turn and can be released on failure',()=>{
  const src=read('frontend/js/noema.js'),attrs=new Set();
  const ctx={S:{turn:1},CFG:{voice:true},V:{root:{setAttribute:k=>attrs.add(k),removeAttribute:k=>attrs.delete(k),hasAttribute:k=>attrs.has(k)}},canSpeak:()=>true,$:()=>null};
  runInNewContext(src.slice(src.indexOf('function holdReply('),src.indexOf('function setMode(')),ctx);
  ctx.holdReply();assert.equal(attrs.size,1);
  ctx.releaseReply();ctx.holdReply();assert.equal(attrs.size,0);
  ctx.S.turn++;ctx.holdReply();assert.equal(attrs.size,1);
  ctx.releaseReply();ctx.CFG.voice=false;ctx.S.turn++;ctx.holdReply();assert.equal(attrs.size,0);
});

test('refresh restores matching cards only while the same reply is authorised',async()=>{
  const src=read('frontend/js/noema.js');
  const last={content:'Answer\n1. Example\nNote'};
  const session={messages:[last],results:{items:[{label:'Example',embed:'https://example.org/embed/1/'}],note:'Note'}};
  const S={session,turn:1},shown=[];
  let allowed=false;
  const restore=runInNewContext(src.slice(src.indexOf('  function resultActions('),src.indexOf('  function resumePrivate('))+'\nrestoreCards',{
    S,$:()=>({isConnected:true}),B:()=>({mediaAccess:async()=>allowed}),playResult(){},
    window:{reviSession:{renderList:()=>shown.push('cards'),nextStep:()=>null}},
    showAnswer:(_,text)=>shown.push(text)
  });
  await restore(session,last,'Question');
  allowed=true;
  await restore(session,{content:'Another reply'},'Question');
  const pending=restore(session,last,'Question');
  S.turn++;
  await pending;
  assert.deepEqual(shown,[]);
  await restore(session,last,'Question');
  assert.deepEqual(shown,['Answer','cards']);
});

test('ambiguous counts ask before choosing a quantity or a result number',()=>{
  const {clarifyCount}=window.reviSession;
  const chart={pool:Array.from({length:12},(_,i)=>({label:String(i+1)}))};
  const prompt=clarifyCount('show 100',chart);
  assert.equal(prompt.count,100);
  assert.equal(prompt.action,undefined);
  assert.equal(clarifyCount(prompt.clarification.choices[0],chart,100).action.result.items.length,12);
  assert.match(clarifyCount('second',chart,100).clarification.question,/only 12/);
  assert.equal(clarifyCount('Result #7',chart,7).action.result.items[0].label,'7');
  assert.match(clarifyCount('show 100',null).clarification.question,/100/);
  assert.equal(clarifyCount('show more',chart,100),null);
});

test('broad topic prompts can be refined or confirmed without repeated questions',()=>{
  const {clarifySearch}=window.reviSession;
  const prompt=clarifySearch('Show me adult videos about travel');
  assert.equal(prompt.search,undefined);
  assert.equal(clarifySearch('Browse topic',null,prompt.pending).search.terms,'travel');
  const title=clarifySearch('second',null,prompt.pending);
  assert.equal(clarifySearch('Night Sky',null,title.pending).search.terms,'Night Sky');
  assert.equal(clarifySearch('Search adult videos for Night Sky').search.terms,'Night Sky');
});

test('explicit quantities override earlier choices and use the full result pool',async()=>{
  const videos=Array.from({length:65},(_,i)=>({id:'item'+i,title:'Example '+i}));
  const env={window:{},URL,URLSearchParams,AbortSignal,fetch:async url=>{
    assert.ok(Number(url.searchParams.get('per_page'))>=50);
    return {ok:true,json:async()=>({videos,total_pages:1})};
  }};
  runInNewContext(read('frontend/js/revi-session.js'),env);
  const api=env.window.reviSession;
  const full=await api.ranking('general',new AbortController().signal,{base:'https://example.org/',image:()=>''});
  const chart=api.firstPage(full,'general');
  const one=api.clarifyCount('show video number 50',chart).action.result;
  assert.equal(one.items.length,1);
  assert.equal(one.items[0].title,'Example 49');
  for(const q of ['i said i want 50 video shown not just 1','show me 50 videos','50 results','please list 50 clips']){
    const result=api.clarifyCount(q,one,100).action.result;
    assert.equal(result.items.length,50);
    assert.equal(result.items[0].title,'Example 0');
    assert.equal(api.browse('show more',result).result.items[0].title,'Example 50');
  }
  assert.equal(api.clarifyCount('show 100 videos',chart).action.result.items.length,65);
  assert.ok(api.clarifyCount('50 videos',null).clarification);
  assert.equal(api.clarifyCount('play video 2',chart),null);
});

test('numbered actions use the whole visible list and stay within it',()=>{
  const api=window.reviSession;
  const items=Array.from({length:100},(_,i)=>({title:'Item '+(i+1),embed:'https://example.org/embed/'+i}));
  const chart={items,pool:items,offset:0,note:'List'};
  const prompt=api.clarifyRequest('play it',chart);
  for(const n of [6,50,100]){
    const choice=api.clarifyRequest(String(n),chart,prompt.choices);
    assert.equal(api.browse(choice.answer,chart).open,items[n-1]);
    assert.equal(api.libraryRequest('save video '+n,chart).item,items[n-1]);
    assert.equal(api.downloadRequest('download video '+n,chart).item,items[n-1]);
  }
  const page={...chart,items:items.slice(0,5)};
  assert.equal(api.browse('play 50',page).open,undefined);
  assert.equal(api.libraryRequest('save 50',page).item,undefined);
  assert.equal(api.downloadRequest('download 50',page).item,undefined);
});

test('routing distinguishes exclusions, information, arithmetic and search',()=>{
  const api=window.reviSession;
  for(const q of ['anime not nsfw','anime do not want adult content']){
    assert.ok(api.animeRequest(q));
    assert.equal(api.searchRequest(q),null);
  }
  for(const q of ['Why is adult animation popular?', 'Why do people watch adult videos?'])
    assert.equal(plan(q,null,'',true).kind,'');
  for(const q of ['solve 18 + x = 25','grade 18 + bonus','18+25'])assert.equal(explicit.test(q),false);
  for(const lead of ['eh','yo','hey','bro','pls','can u']){
    assert.equal(api.searchRequest(lead+', find adult clips for Night Sky pls lah').terms,'Night Sky');
  }
  assert.equal(api.searchRequest('search adult cartoons titled "star"').terms,'star');
});
test('prompt parsers ignore non-text inputs and recognise drawing synonyms',()=>{
  const ctx={window:{}};
  runInNewContext(read('frontend/js/revi-art.js'),ctx);
  const {request}=ctx.window.reviArt;
  const {searchRequest,downloadRequest,browse,clarifyRequest,libraryRequest}=window.reviSession;
  for(const parse of [request,searchRequest,downloadRequest,browse,clarifyRequest,libraryRequest]){
    for(const value of [null,undefined,{},42,[]])assert.equal(parse(value),null);
  }
  for(const verb of ['sketch','illustrate','doodle'])assert.equal(request(verb+' an adult illustration'),'adult illustration');
});

test('external links require HTTPS in both renderers',()=>{
  const node=()=>({children:[],append(...items){this.children.push(...items);}});
  const ctx={window:{},URL,document:{createElement:node}};
  runInNewContext(read('frontend/js/revi-session.js'),ctx);
  const {siteLink,renderList}=ctx.window.reviSession;
  for(const href of ['javascript:void(0)','data:text/plain,example','http://example.org/','invalid','https://example.org/']){
    const box=node(),valid=href.startsWith('https:');
    siteLink(box,href);
    assert.equal(box.children[0]?.href,valid?href:undefined);
    renderList(box,{items:[{href,label:'Example'}]},false);
    assert.equal(box.children.at(-1).children[0].children[0].href,valid?href:undefined);
  }
});

test('information questions and malformed inputs do not select previous results',()=>{
  const prev={kind:'general'};
  for(const input of [null,undefined,42,{},'How do filters detect images?']){
    const result=plan(input,prev,'',true);
    assert.equal(result.rank,'');
    assert.equal(result.useModel,true);
    assert.equal(window.reviSession.lookup(input,prev).kind,'');
  }
});

test('guide recognises natural questions and its shortcuts stay navigable',()=>{
  const api=window.reviSession;
  for(const q of ['What I can do','What can I do here?','what can you do?','Media help'])assert.ok(api.wantsGuide(q));
  for(const q of ['help with homework',null,'what can I do about this?'])assert.equal(api.wantsGuide(q),false);
  const page=api.firstPage({items:Array.from({length:8},(_,i)=>({label:String(i),seconds:i+1,views:i})),note:'Test'},'videos');
  const next=api.browse('Show more',page).result;
  assert.equal(next.offset,5);
  assert.equal(api.browse('Previous results',next).result.offset,0);
  assert.equal(api.browse('Longer ones',page).result.items[0].seconds,8);
  for(const q of ['Animated videos','General videos','Popular performers'])assert.ok(api.lookup(q).kind);
});

test('a single result keeps its visible number for follow-up actions',()=>{
  const api=window.reviSession;
  const items=Array.from({length:60},(_,i)=>({label:String(i+1),embed:'https://example.org/'+i}));
  const chart=api.firstPage({items,note:'Test'},'videos');
  const single=api.clarifyCount('Result #50',chart).action.result;
  assert.equal(api.browse('Play 50',single).open,items[49]);
  assert.equal(api.libraryRequest('Save 50',single).item,items[49]);
  assert.equal(api.downloadRequest('Download 50',single).item,items[49]);
  assert.equal(api.browse('Play 49',single).open,undefined);
});

test('preview changes survive immediate reload and stale controls cannot overwrite the active chat',()=>{
  const src=read('frontend/js/noema.js'), S={};
  let saved=null;
  const open=runInNewContext(src.slice(src.indexOf('  function openPrivate('),src.indexOf('  function endPrivate('))+'\nopenPrivate',{
    S, savedPrivate:()=>JSON.parse(saved), PRIVATE:()=>'chat',
    localStorage:{setItem:(_,value)=>{saved=value}}
  });
  const first=S.session=open();
  first.log.push({text:'Test'});
  first.compact=true;
  first.onPreviewChange();
  const next=S.session=open();
  assert.equal(next.compact,true);
  next.compact=false;
  next.onPreviewChange();
  first.onPreviewChange();
  assert.equal(open().compact,false);
});

test('player navigation skips unavailable rows and preserves result numbers',()=>{
  const document={createElement:()=>({setAttribute(){},append(...nodes){this.children=nodes},focus(){}})};
  const context={document,window:{},URL};
  runInNewContext(read('frontend/js/revi-session.js'),context);
  const parent=document.createElement(),items=[{embed:'https://example.org/1'},{},{embed:'https://example.org/3'}];
  let selected;
  context.window.reviSession.playerNavigation(parent,items,items[0],item=>selected=item);
  const [prev,count,next]=parent.children[0].children;
  assert.equal(prev.disabled,true);
  next.onclick();
  assert.equal(selected,items[2]);
  assert.equal(count.textContent,'3 of 3');
  assert.equal(next.disabled,true);
  prev.onclick();
  assert.equal(selected,items[0]);
});

test('range jumps preserve ordering and reopen the page around a single match',()=>{
  const api=window.reviSession;
  const chart=api.firstPage({items:Array.from({length:13},(_,seconds)=>({seconds}))},'videos');
  const sorted=api.browse('Longest',chart).result;
  const single=api.clarifyCount('Result #12',sorted).action.result;
  const last=api.browse('Results page 3',single).result;
  assert.equal(last.position,undefined);
  assert.equal(last.offset,10);
  assert.deepEqual(last.items,sorted.pool.slice(10));
  assert.equal(api.browse('Page 4',last).result,undefined);
  assert.equal(api.browse('Previous results',last).result.offset,5);
});

test('printed ranks and page ordinals select the same visible item after sorting',()=>{
  const api=window.reviSession;
  const chart=api.firstPage({items:Array.from({length:13},(_,seconds)=>({seconds,embed:'https://example.org/'+seconds}))},'videos');
  const last=api.browse('Page 3',api.browse('Longest',chart).result).result;
  const expected=last.items[1];
  for(const ref of ['12','the second one','2']){
    assert.equal(api.browse('Play '+ref,last).open,expected);
    assert.equal(api.libraryRequest('Save '+ref,last).item,expected);
    assert.equal(api.downloadRequest('Download '+ref,last).item,expected);
  }
  assert.equal(api.browse('Play 10',last).open,undefined);
  assert.equal(api.libraryRequest('Save 14',last).item,undefined);
});

test('open choices use a single random result while explicit titles stay literal',()=>{
  const api=window.reviSession;
  const previous={kind:'videos'};
  for(const q of ['anything','anything lah','surprise me','you pick','give me any one','just anything random hentai video']){
    const {search}=api.clarifySearch(q,previous,{kind:'videos',terms:'old'});
    assert.equal(search.random,true,q);
    assert.equal(search.terms,'',q);
    assert.equal(search.kind,'videos',q);
  }
  for(const q of ['"Anything"','titled "Anything"','search hentai titled "Anything"']){
    const {search}=api.clarifySearch(q,previous);
    assert.equal(search.terms,'Anything',q);
    assert.ok(!search.random);
  }
  for(const q of ['cancel','not anything','anything about history','anything else?','do not pick anything']){
    assert.ok(!api.clarifySearch(q,previous)?.search?.random,q);
  }
  const items=[{label:'A'},{label:'B'}];
  const pick=api.firstPage({items},'videos',true);
  assert.equal(pick.items.length,1);
  assert.ok(items.includes(pick.items[0]));
  assert.equal(pick.pool.length,1);
  assert.equal(items.length,2);
  assert.equal(api.firstPage({items:[]},'videos',true).items.length,0);
});

test('another pick stays in the same category and never repeats an embed',()=>{
  const api=window.reviSession;
  const items=['a','b','a','c'].map(embed=>({embed}));
  let page=api.firstPage({items},'general',true);
  const seen=new Set([page.items[0].embed]);
  for(const q of ['another one','please show me a different video']){
    assert.equal(api.clarifyRequest(q,page),null);
    assert.ok(!api.clarifySearch(q,page).search);
    page=api.browse(q,page).result;
    assert.equal(page.kind,'general');
    assert.equal(page.items.length,1);
    assert.equal(page.pool.length,1);
    seen.add(page.items[0].embed);
  }
  assert.equal(seen.size,3);
  assert.match(api.browse('reroll',page).text,/No more/);
  assert.ok(!api.nextStep(page).choices.includes('Another one'));
  assert.equal(api.browse('another one',api.firstPage({items},'general')),null);
  assert.equal(api.browse('not another one',page),null);
});
