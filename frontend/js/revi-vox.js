// VOICEVOX Engine's local HTTP interface. Never follow redirects or persist speech.
window.reviVox = (() => {
  const base = 'http://127.0.0.1:50021';
  async function request(path, options, signal) {
    const response = await fetch(base + path, {
      ...options, signal, credentials:'omit', redirect:'error', cache:'no-store', referrerPolicy:'no-referrer'
    });
    if (!response.ok) throw Object.assign(Error('VOICEVOX returned HTTP ' + response.status),{status:response.status});
    return response;
  }
  async function version(signal) {
    const value=await (await request('/version',{},signal)).json();
    if (typeof value!=='string' || !/^\d+\.\d+\.\d+[\w.+-]*$/.test(value)) throw Error('Unexpected engine version');
    return value;
  }
  function failure(error) {
    if(error.name==='NotAllowedError') return 'Allow audio playback, then try again.';
    const step=error.stage || 'Playback';
    if(error.name==='TimeoutError') return step+' timed out. Wait for the engine to finish loading and retry.';
    if(error.status) return step+' failed (HTTP '+error.status+'). Check the engine window.';
    if(error.stage) return step+' failed. Open Analytics > AI to check the engine.';
    return 'Audio playback failed. Check browser audio permissions or try Analytics > AI.';
  }
  // Keep original credits for attribution. Unknown voice packs retain their own labels.
  const names = {
    "四国めたん": "Shikoku Metan",
    "ずんだもん": "Zundamon",
    "春日部つむぎ": "Kasukabe Tsumugi",
    "雨晴はう": "Amehare Hau",
    "波音リツ": "Namine Ritsu",
    "玄野武宏": "Kurono Takehiro",
    "白上虎太郎": "Shirakami Kotaro",
    "青山龍星": "Aoyama Ryusei",
    "冥鳴ひまり": "Meimei Himari",
    "九州そら": "Kyushu Sora",
    "もち子さん": "Mochiko-san",
    "剣崎雌雄": "Kenzaki Mesuo",
    "WhiteCUL": "WhiteCUL",
    "後鬼": "Goki",
    "No.7": "No.7",
    "ちび式じい": "Chibishiki Jii",
    "櫻歌ミコ": "Ouka Miko",
    "小夜/SAYO": "Sayo",
    "ナースロボ＿タイプＴ": "Nurse Robot Type T",
    "†聖騎士 紅桜†": "Holy Knight Benizakura",
    "雀松朱司": "Wakamatsu Akashi",
    "麒ヶ島宗麟": "Kigashima Sorin",
    "春歌ナナ": "Haruka Nana",
    "猫使アル": "Nekotsuka Al",
    "猫使ビィ": "Nekotsuka Bee",
    "中国うさぎ": "Chugoku Usagi",
    "栗田まろん": "Kurita Maron",
    "あいえるたん": "Ieltan",
    "満別花丸": "Memanbetsu Hanamaru",
    "琴詠ニア": "Kotoyomi Nia",
    "Voidoll": "Voidoll",
    "ぞん子": "Zonko",
    "中部つるぎ": "Chubu Tsurugi",
    "離途": "Rito",
    "黒沢冴白": "Kurosawa Saehaku",
    "ユーレイちゃん": "Yurei-chan",
    "東北ずん子": "Tohoku Zunko",
    "東北きりたん": "Tohoku Kiritan",
    "東北イタコ": "Tohoku Itako",
    "あんこもん": "Ankomon",
    "夜語トバリ": "Yogatari Tobari",
    "暁記ミタマ": "Akatsuki Mitama",
    "里石ユカ": "Satoishi Yuka",
    "ブイブイ・コバコ": "VV Kobako"
  };
  const expressions = {
    "あまあま": "Sweet",
    "うきうき": "Excited",
    "おこ": "Annoyed",
    "おちつき": "Calm",
    "おどおど": "Timid",
    "おどろき": "Surprised",
    "かなしい": "Sad",
    "かなしみ": "Sorrowful",
    "けだるげ": "Weary",
    "こわがり": "Scared",
    "ささやき": "Whisper",
    "しっとり": "Gentle",
    "たのしい": "Happy",
    "つぼみ": "Budding",
    "つよつよ": "Strong",
    "なみだめ": "Teary",
    "ぬいぐるみver.": "Plush toy",
    "のんびり": "Relaxed",
    "びえーん": "Sobbing",
    "びくびく": "Nervous",
    "ふつう": "Natural",
    "ぶりっ子": "Cutesy",
    "へろへろ": "Exhausted",
    "よわよわ": "Weak",
    "わーい": "Cheering",
    "アナウンス": "Announcer",
    "クイーン": "Queen",
    "シリアス": "Serious",
    "セクシー": "Sultry",
    "セクシー／あん子": "Sultry (Anko)",
    "ツクモちゃん": "Tsukumo",
    "ツンギレ": "Snappy",
    "ツンツン": "Aloof",
    "ノーマル": "Normal",
    "ヒソヒソ": "Hushed",
    "ヘロヘロ": "Exhausted",
    "ボーイ": "Boyish",
    "ロリ": "Childlike",
    "不機嫌": "Grumpy",
    "人見知り": "Shy",
    "人間ver.": "Human",
    "人間（怒り）ver.": "Angry human",
    "低血圧": "Sleepy",
    "元気": "Energetic",
    "内緒話": "Confiding",
    "呆れ": "Exasperated",
    "哀しみ": "Sorrowful",
    "喜び": "Joyful",
    "囁き": "Whisper",
    "実況風": "Commentary",
    "怒り": "Angry",
    "恐怖": "Fearful",
    "悲しみ": "Sad",
    "明るい": "Bright",
    "楽々": "Easygoing",
    "泣き": "Crying",
    "熱血": "Passionate",
    "甘々": "Sweet",
    "第二形態": "Second form",
    "絶望と敗北": "Defeated",
    "覚醒": "Awakened",
    "読み聞かせ": "Storytelling",
    "鬼ver.": "Ogre"
  };
  // How each voice sounds (for the speaker list), and the ones most people like best. Unknown packs go under Other.
  const BOY = new Set(['Kurono Takehiro','Shirakami Kotaro','Aoyama Ryusei','Kenzaki Mesuo','Chibishiki Jii','Holy Knight Benizakura','Wakamatsu Akashi','Kigashima Sorin','Kurita Maron','Memanbetsu Hanamaru','Chubu Tsurugi']);
  const GIRL = new Set(['Shikoku Metan','Zundamon','Kasukabe Tsumugi','Amehare Hau','Meimei Himari','Kyushu Sora','Mochiko-san','WhiteCUL','Goki','No.7','Ouka Miko','Sayo','Nurse Robot Type T','Haruka Nana','Nekotsuka Al','Nekotsuka Bee','Chugoku Usagi','Ieltan','Kotoyomi Nia','Voidoll','Zonko']);
  const TOP = ['Shikoku Metan','Zundamon','Kasukabe Tsumugi','Meimei Himari','Kurono Takehiro','Aoyama Ryusei','Shirakami Kotaro'];
  function describe(voice) {
    const [credit, tone] = voice.name.split(' · '), speaker = names[credit] || credit;
    return {...voice, speaker, expression:expressions[tone] || tone || 'Default', kind:BOY.has(speaker) ? 'boy' : GIRL.has(speaker) ? 'girl' : 'other', top:TOP.indexOf(speaker)};
  }
  // [label, [[credit, speaker], ...]] for an <optgroup> list: recommended first, then girl, boy and other voices.
  function groups(list) {
    const seen = new Map(); for (const v of Array.isArray(list) ? list : []) if (v) if (!seen.has(v.credit)) seen.set(v.credit, v);
    const all = [...seen.values()], pick = f => all.filter(f).map(v => [v.credit, v.speaker]);
    return [['Recommended', all.filter(v => v.top >= 0).sort((a, b) => a.top - b.top).map(v => [v.credit, v.speaker + (v.kind === 'boy' ? ' (boy)' : ' (girl)')])],
      ['Girl voices', pick(v => v.top < 0 && v.kind === 'girl')], ['Boy voices', pick(v => v.top < 0 && v.kind === 'boy')], ['Other voices', pick(v => v.top < 0 && v.kind === 'other')]].filter(g => g[1].length);
  }
  async function speakers(signal) {
    const list = await (await request('/speakers', {}, signal)).json();
    const voices = list.flatMap(person => person.styles.filter(s =>
      (!s.type || s.type === 'talk' || s.type === 'streaming_talk') && Number.isSafeInteger(s.id) && s.id >= 0
    ).map(s => ({id:s.id, credit:person.name, name:person.name + ' · ' + s.name, localService:true})));
    if (!voices.length) throw Error('No speaking voices installed');
    return voices.map(describe).sort((a,b) =>
      a.speaker.localeCompare(b.speaker,'en') ||
      Number(b.expression==='Normal')-Number(a.expression==='Normal') ||
      a.expression.localeCompare(b.expression,'en'));
  }
  async function render(text, id, rate, pitch, signal) {
    if (!Number.isSafeInteger(id) || id < 0) throw Error('Select a speaker.');
    let stage='Speech query';
    try {
      const query = await (await request('/audio_query?speaker='+id+'&text='+encodeURIComponent(text), {method:'POST'},signal)).json();
      query.speedScale = Math.max(.5, Math.min(2, rate));
      query.pitchScale = Math.max(-.15, Math.min(.15, Math.log2(pitch)*.65));
      query.prePhonemeLength = .035;
      query.postPhonemeLength = .06;
      stage='Speech synthesis';
      const response = await request('/synthesis?speaker='+id, {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(query)
      },signal);
      const wav = await response.blob();
      if (wav.size < 44 || !wav.type.startsWith('audio/')) throw Error('Invalid audio');
      return wav;
    } catch(error) {
      throw Object.assign(new Error(error.message),{name:error.name,status:error.status,stage});
    }
  }
  // Keep only fixed greetings and the last test sample in page memory.
  const greetings = new Set(['夜更かしですね。','おかえりなさい。','次は？','ご用は？','こんにちは。','こんばんは。','おはようございます。']);
  const clips = new Map();
  function greeting(text,id,rate,pitch) {
    const key=JSON.stringify([text,id,rate,pitch]);
    if (!clips.has(key)) {
      // A turn may join an in-flight warmup. Its cancellation must not poison later turns.
      const pending=render(text,id,rate,pitch,AbortSignal.timeout(30000));
      pending.catch(()=>{ if(clips.get(key)===pending) clips.delete(key); });
      if (clips.size>=8) clips.delete(clips.keys().next().value);
      clips.set(key,pending);
    }
    return clips.get(key);
  }
  function warmGreeting(voice,rate,pitch,returning) {
    if (!voice) return;
    const hour=new Date().getHours();
    const text=returning?'おかえりなさい。':hour<5?'夜更かしですね。':hour<12?'おはようございます。':hour<18?'こんにちは。':'こんばんは。';
    if (text) greeting(text,voice.id,rate,pitch);
  }
  let sample;
  // English voices are optional. Do not download the model for browser or Japanese speech.
  const englishVoices = Object.entries({
    af:'Heart Bella Nicole Sky Aoede Alloy Jessica Kore Nova River Sarah',
    am:'Adam Echo Eric Fenrir Liam Michael Onyx Puck Santa',
    bf:'Alice Emma Isabella Lily', bm:'Daniel Fable George Lewis'
  }).flatMap(([group,names])=>names.split(' ').map(name=>({
    id:group+'_'+name.toLowerCase(), name, localService:true,
    group:(group[0]==='a'?'American':'British')+' · '+(group[1]==='f'?'Female':'Male')
  })));
  // Anime pitch: English clips play a little higher and brighter (1 = natural)
  let cute=1;
  let worker, serial=0;
  const jobs=new Map();
  // Only fixed phrases can be reused. No user text or reply history is stored.
  const englishClips=new Map();
  const stock=new Set(['Hello there!','Is there anything you’d like to talk about or ask?','Hey again.','What’s next?','Still here.','What do you need?']);
  async function fixedClip(text,voice,rate,progress) {
    // Only these built-in English lines can enter Cache Storage, never arbitrary replies.
    const index=[...stock].indexOf(text);
    if (index<0) throw Error('Unknown greeting');
    let cache,url;
    try {
      cache=await caches.open('revi-english-greetings-v1');
      url=new URL('./greeting/'+voice.id+'/'+rate+'/'+index,location.href).href;
      const saved=await cache.match(url);
      if (saved) return await saved.blob();
    } catch {}
    const wav=await englishAudio(text,voice,rate,AbortSignal.timeout(180000),progress);
    if (cache && url) {
      cache.put(url,new Response(wav)).then(async()=>{
        const keys=await cache.keys();
        for (const key of keys.slice(0,Math.max(0,keys.length-12))) await cache.delete(key);
      }).catch(()=>{});
    }
    return wav;
  }
  function stockAudio(text,voice,rate,progress) {
    const key=JSON.stringify([voice.id,rate,text]);
    if (!englishClips.has(key)) {
      const pending=fixedClip(text,voice,rate,progress);
      pending.catch(()=>{if(englishClips.get(key)===pending) englishClips.delete(key)});
      if (englishClips.size>=8) englishClips.delete(englishClips.keys().next().value);
      englishClips.set(key,pending);
    }
    return englishClips.get(key);
  }
  function warmEnglish(voice,rate) {
    if (voice) stockAudio('Hello there!',voice,rate);
  }
  function closeEnglish() {
    worker?.terminate();
    worker=null;
    for (const job of jobs.values()) job.finish(null);
  }
  async function englishAudio(text,voice,speed,signal,progress) {
    signal.throwIfAborted();
    if (!worker) {
      worker=new Worker('./frontend/js/revi-english-worker.js?v=2',{type:'module'});
      worker.onerror=closeEnglish;
      worker.onmessage=({data})=>{
        if (data.percent!=null) {
          for (const job of jobs.values()) job.progress?.(data.percent);
        } else jobs.get(data.id)?.finish(data.wav);
      };
    }
    return new Promise((resolve,reject)=>{
      const id=++serial;
      const abort=()=>finish(null);
      function finish(wav) {
        jobs.delete(id);
        signal.removeEventListener('abort',abort);
        if (wav?.size>44) resolve(wav);
        else reject(signal.reason || Error('English voice unavailable'));
      }
      jobs.set(id,{finish,progress});
      signal.addEventListener('abort',abort,{once:true});
      worker.postMessage({id,text,voice:voice.id,speed});
    });
  }
  async function playParts(parts, voice, rate, pitch, signal, onStart, preview=false, progress) {
    if (!parts.length) return;
    const key = preview && parts.length===1 && JSON.stringify([voice.id,rate,pitch,parts[0]]);
    const job = new AbortController();
    const active = AbortSignal.any([signal,job.signal]);
    const prepare = async i => {
      active.throwIfAborted();
      if (voice.group) {
        if (key && sample?.key===key) return sample.wav;
        if (stock.has(parts[i])) {
          const audio=stockAudio(parts[i],voice,rate,progress);
          return new Promise((resolve,reject)=>{
            const stop=()=>reject(active.reason);
            active.addEventListener('abort',stop,{once:true});
            audio.then(resolve,reject).finally(()=>active.removeEventListener('abort',stop));
          });
        }
        return englishAudio(parts[i],voice,rate,AbortSignal.any([active,AbortSignal.timeout(180000)]),progress);
      }
      const deadline = AbortSignal.any([active,AbortSignal.timeout(60000)]);
      const saved = sample;
      if (key && saved?.key===key) {
        await version(deadline);
        return saved.wav;
      }
      if (!preview && greetings.has(parts[i])) {
        return greeting(parts[i],voice.id,rate,pitch);
      }
      return render(parts[i],voice.id,rate,pitch,deadline);
    };
    // Make the next two parts while one plays, so there is no gap. A part that fails is tried once more,
    // then skipped (its words still show), so one bad sentence never stops the rest of the reply.
    const made=new Map(), make=i=>{
      if (i>=parts.length) return null;
      if (!made.has(i)) { const p=prepare(i).catch(()=>{ active.throwIfAborted(); return prepare(i); }); p.catch(()=>{}); made.set(i,p); }
      return made.get(i);
    };
    let i=0, played=0, first;
    try {
      make(0); make(1);
      for (; i<parts.length; i++) {
        let wav;
        try { wav=await make(i); }
        catch(error) {
          if (active.aborted || error?.name==='NotAllowedError') throw error;
          first ??= error; onStart(parts[i], 0); make(i+1); make(i+2); continue;
        }
        let started=false;
        try {
          await playWav(wav,AbortSignal.any([active,AbortSignal.timeout(180000)]),duration=>{
            if (active.aborted || started) return;
            started=true; onStart(parts[i], duration); make(i+1); make(i+2);
          }, voice.group ? cute : 1);
          played++;
        } catch(error) {
          if (active.aborted || error?.name==='NotAllowedError') throw error;
          first ??= error; make(i+1); make(i+2);
        }
        made.delete(i);
        if (key) sample={key,wav};
      }
      if (!played && first) throw first;
    } catch(error) {
      if (!signal.aborted) error.partIndex=i;
      throw error;
    } finally { job.abort(); }
  }
  // How loud each moment of a clip is (60 steps a second), so the avatar's mouth follows the real sound.
  let decoder;
  async function loudness(wav) {
    try {
      if (!window.reviVrm) return null; // only needed when an avatar is on screen
      decoder ??= new (window.AudioContext||window.webkitAudioContext)();
      const buf=await decoder.decodeAudioData(await wav.arrayBuffer()), d=buf.getChannelData(0), step=Math.max(1,Math.round(buf.sampleRate/60)), out=new Float32Array(Math.ceil(d.length/step)), zc=new Float32Array(out.length);
      let peak=0;
      for (let k=0;k<out.length;k++) { let sum=0,cross=0; const end=Math.min(d.length,(k+1)*step); for (let j=k*step;j<end;j++) { sum+=d[j]*d[j]; if (j>k*step&&(d[j]>=0)!==(d[j-1]>=0)) cross++; } out[k]=Math.sqrt(sum/Math.max(1,end-k*step)); zc[k]=cross/Math.max(1,end-k*step)*buf.sampleRate; if (out[k]>peak) peak=out[k]; }
      if (peak>0) for (let k=0;k<out.length;k++) out[k]=Math.min(1,out[k]/peak);
      /* mouth shape from how bright the sound is: dark = round (u), middle = open (a), bright = wide (i) */
      out.shape=Array.from(zc,(z,k)=>out[k]<.08?null:z<900?'ou':z<2200?'aa':'ih');
      return out;
    } catch { return null; }
  }
  async function playWav(wav,signal,onStart,shift=1) {
    signal.throwIfAborted();
    const url = URL.createObjectURL(wav), audio = new Audio(url), env = await loudness(wav);
    let abort, raf = 0;
    const frame = typeof requestAnimationFrame === 'function';
    const lip = () => { if (!frame) return; raf = requestAnimationFrame(lip); if (env && !audio.paused) { const k = Math.min(env.length - 1, Math.floor(audio.currentTime * 60)); window.reviVrm?.level?.(env[k] || 0, env.shape?.[k]); } };
    try {
      await new Promise((resolve,reject)=>{
        abort=()=>reject(signal.reason);
        signal.addEventListener('abort',abort,{once:true});
        if (shift!==1) { audio.preservesPitch=false; audio.playbackRate=shift; }
        audio.onplaying=()=>{ onStart(audio.duration/shift); if (!raf) lip(); };
        audio.onended=resolve;
        audio.onerror=()=>reject(Error('Audio playback failed'));
        audio.play().catch(reject);
      });
    } finally {
      signal.removeEventListener('abort',abort); if (frame) cancelAnimationFrame(raf); window.reviVrm?.level?.(0);
      audio.onplaying=null; audio.pause(); audio.removeAttribute('src'); URL.revokeObjectURL(url);
    }
  }
  return {setCute:x=>{cute=Math.max(.9,Math.min(1.25,+x||1))},englishVoices,warmEnglish,closeEnglish,describe,groups,speakers,render,playParts,warmGreeting,clearSample:()=>{sample=null;clips.clear()},version,failure};
})();
