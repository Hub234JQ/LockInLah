// In-memory replies are isolated from Revi's saved chat, narration and study context.
(function () {
  const explicit = /(?:^|\W)18(?:\+|\s+plus\b)(?!\s*\d)|\b(?:hentai|ggg-h|nsfw|erotica?|sex(?:ual|ually)?|masturb\w*|blowjobs?|adult stuff|nudes?|naked|topless|porn(?:ography|ographic|stars?|hub)?|adult[- ](?:clips?|cartoons?|images?|pictures?|art|illustrations?|media|content|entertainment|animation|anime|movies?|videos?|films?|stars?|performers?|actress(?:es)?))\b/i;
  // Resolve exclusions before deciding whether prior search context applies.
  function animeRequest(input) {
    const raw=String(input).trim();
    if (!/\banime\b/i.test(raw)) return null;
    const clean=raw.replace(/\b(?:not|no|without|instead of|rather than|do not want|dun want|don['’]?t want)\s+(?:any\s+)?(?:hentai|nsfw|porn(?:ography)?|adult(?: content)?|18\+)(?:\s*\/\s*(?:hentai|nsfw|porn|18\+))*(?=\W|$)/gi,' ')
      .replace(/\s+/g,' ').replace(/^[, .!-]+|[, .!?-]+$/g,'').trim();
    if (explicit.test(clean) || /\b(?:not|no|without) anime\b/i.test(clean)) return null;
    const simple=/^(?:(?:please|can you|could you|revi|i want|i mean|i meant|i want to see|show|show me|give me|find|find me|display|an?|some|another|normal|regular|just|only|safe|pictures?|images?|photos?|pics?|of|for)\s+)*anime(?:\s+(?:pictures?|images?|pics?|art|illustrations?|wallpapers?|photos?|please|instead|only))*$/i.test(clean);
    return {clean,simple};
  }
  const advice = /\b(?:recommend\w*|suggest\w*|picks?|prefer\w*|which|why|similar|worth|should i|tell me about|explain|describe|compare)\b/i;
  const siteOrigin='https://www.pornhub.com';
  const siteName=siteOrigin.slice('https://www.'.length);
  function requestedSite(q,previous){
    const address=q.match(/(?:^|\s)(?:site:)?((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[^\s]*)?)/i);
    const named=/\bpornhub\b/i.test(q);
    if(!address&&!named&&!(previous?.kind==='site'&&/^(?:show(?: me)?(?: some)? (?:videos?|clips?)|browse|find|search|look up)\b/i.test(q)))return;
    if(!/\b(?:find|show|watch|play|videos?|clips?|search|look up|browse|open)\b/i.test(q)&&!address)return;
    let rest=q;
    if(address){
      let url;
      try{url=new URL((/^https?:/i.test(address[1])?'':'https://')+address[1].replace(/[.,!]+$/,''))}catch{return {kind:'unknown'}}
      const host=url.hostname.replace(/^www\./,'');
      if(host!==siteName||url.username||url.password||url.port)return {kind:'unknown'};
      const key=url.pathname==='/view_video.php'?url.searchParams.get('viewkey'):url.pathname.match(/^\/embed\/([a-z0-9]+)\/?$/i)?.[1];
      if(key&&/^[a-z0-9]{5,64}$/i.test(key))return {kind:'site-video',terms:key};
      if(!['/','/video','/video/','/video/search','/video/search/'].includes(url.pathname))return {kind:'unknown'};
      if(url.searchParams.has('search'))return {kind:'site',terms:url.searchParams.get('search').trim().slice(0,120)};
      rest=q.replace(address[0],' ');
    }
    if(address&&/^(?:what(?:'?s| is)?(?: in| on)?|tell me about)\s*[?.!]*$/i.test(rest.trim()))
      return {kind:'site-info',site:siteName,description:siteName+' is an adult video site. You can browse videos by category or search by keyword.'};
    const terms=rest.replace(/\b(?:pornhub|can you|could you|please|show|me|find|look up|search|browse|porn|adult|videos?|clips?)\b/gi,' ')
      .replace(/\s+/g,' ').trim().replace(/^(?:(?:on|from|in|for|some|a|an)\b\s*)+/i,'').replace(/\s+(?:in|from|on)$/i,'').replace(/[?.!]+$/,'').trim();
    return {kind:'site',terms:terms.slice(0,120)};
  }
  function httpsUrl(value){
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? url.href : '';
    } catch { return ''; }
  }
  function siteLink(box,href){
    href=httpsUrl(href);
    if(!href)return;
    const a=document.createElement('a');
    a.className='noe-chip chip';a.href=href;a.target='_blank';a.rel='noopener noreferrer';
    a.textContent='Open search on '+siteName;box.append(a);
  }
  function siteItem(key,title,image){
    return {label:title,title,embed:siteOrigin+'/embed/'+key,image,playOnly:true};
  }
  async function siteResults(terms,signal,source){
    const url=new URL('/webmasters/search',siteOrigin);
    url.searchParams.set('thumbsize','small');
    if(terms)url.searchParams.set('search',terms);
    else url.searchParams.set('ordering','mostviewed');
    const external=new URL(terms?'/video/search':'/video',siteOrigin);
    if(terms)external.searchParams.set('search',terms);
    const items=[],seen=new Set();
    const add=(key,title,thumb)=>{
      if(typeof key!=='string'||!/^[a-z0-9]{5,64}$/i.test(key)||typeof title!=='string'||!title.trim()||seen.has(key)||items.length>=videoLimit)return;
      let image='';
      try{const t=new URL(thumb);if(t.protocol==='https:'&&t.hostname.endsWith('.phncdn.com')&&!t.username&&!t.password&&!t.port)image=t.href}catch{}
      seen.add(key);items.push(siteItem(key,title.trim().slice(0,120),image));
    };
    try{
      const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(7000)])});
      if(!r.ok)throw Error();
      const data=await r.json();
      if(!Array.isArray(data.videos))throw Error();
      for(const v of data.videos)add(v.video_id,v.title,v.thumb||v.default_thumb);
    }catch{
      signal.throwIfAborted();
      try{
        const doc=await source.readPage(external.href,9000,r=>source.browserPage(r),html=>source.parsePage(html),{background:true});
        signal.throwIfAborted();
        for(const a of doc.querySelectorAll('a[href*="view_video.php?viewkey="]')){
          const u=new URL(a.getAttribute('href'),siteOrigin);
          if(u.origin!==siteOrigin||u.pathname!=='/view_video.php')continue;
          const img=a.querySelector('img');
          add(u.searchParams.get('viewkey'),a.title||img?.alt||a.textContent,img?.getAttribute('data-src')||img?.getAttribute('src'));
        }
        if(!items.length)throw Error();
      }catch{
        signal.throwIfAborted();
        return {items:[],external:external.href,label:'Could not read results from '+siteName+' here. No other catalogue was used.'};
      }
    }
    return {site:siteName,items,label:items.length?'Results from '+siteName:'No matching videos on '+siteName+'.',note:items.length?'Source order · Playback only':''};
  }
  function searchRequest(q,previous) {
    if(typeof q!=='string')return null;
    q=q.trim().replace(/^(?:(?:eh|yo|hey|bro|pls|please|can u|can you|could you|revi)[,\s]+)+/i,'')
      .replace(/(?:[,\s]+(?:pls|please|lah))+[?.!]*$/i,'');
    if (animeRequest(q)) return null;
    q=q.replace(/^got\s+(.+?)\s+bo[?.!]*$/i,'show $1');
    const site=requestedSite(q,previous);
    if(site)return site;
    if(/^(?:hentai|porn|adult anime|adult) (?:videos?|clips?|movies?)[?.!]*$/i.test(q.trim()))q='show '+q;
    const match=q.match(/^(?:search(?: for)?|look up|find|show)(?: me)?\s+(.+)/i);
    if(!match||(!explicit.test(q)&&!previous?.kind))return null;
    if(!explicit.test(q)&&!/^(?:search|look up|find)\b/i.test(q))return null;
    if(/\b(?:top|weekly|popular|trending|performers?|(?:porn|adult)\s*stars?|more|similar|next|previous)\b/i.test(q))return null;
    const terms=match[1].replace(/\badult-(?=clips?\b|cartoons?\b)/gi,'adult ').replace(/^(?:a|an|some|any|the)\s+(?=adult\b|hentai\b|porn\b|anime\b|videos?\b)/i,'').replace(/\b(?:hentai|ggg-h|nsfw|porn(?:ography|ographic)?|adult|anime|animated|animation|cartoons?|videos?|clips?|movies?|films?)\b|18\+/gi,' ')
      .replace(/\s+/g,' ').trim().replace(/^(?:for|about|called|titled|of|on)\s+/i,'').replace(/^["']|["'?.!]+$/g,'').trim();
    if(/\b(?:images?|pictures?|photos?|previews?)\b/i.test(terms)||terms.length>120)return null;
    const animated=explicit.test(q)?/hentai|ggg-h|anime|animat|cartoon/i.test(q):previous.kind==='videos'||previous.kind==='weekly';
    return {terms,kind:animated?'videos':'general'};
  }
  const videoLimit=100;
  function clarifyCount(q,chart,pending){
    if(typeof q!=='string')return null;
    const input=q.trim().toLowerCase().replace(/[.!?]+$/,'');
    const request=input.replace(/\s+/g,' ').replace(/^(?:(?:please|i said|i meant|can you|could you)[, ]+)+/,'')
      .replace(/^(?:show(?: me)?|give me|list|display|i want|i need|i'd like) (?:the first |a list of )?/,'');
    const quantity=request.match(/^([1-9]\d{0,5}) (?:videos?|clips?|results?|items?)(?: shown| displayed)?(?:,? not (?:just |only )?(?:one|1))?(?: please)?$/);
    const ordinal=request.match(/^(?:video|clip|result|item) (?:number |#)?([1-9]\d{0,5})$/);
    const match=input.match(/^(?:please )?show(?: me)? ([1-9]\d{0,5})$/);
    const count=Number(quantity?.[1]||ordinal?.[1]||match?.[1]||pending);
    if(!count)return null;
    const all=count+' results',single='Result #'+count;
    const list=chart?.pool||chart?.items||[];
    if(match){
      if(!list.length)return {clarification:{question:'What would you like me to show '+count+' of?',choices:[]}};
      return {count,clarification:{question:'Do you mean '+all+' or result number '+count+'?',choices:[all,single]}};
    }
    if(!list.length&&(quantity||ordinal))return {clarification:{question:'Which list or topic should I use?',choices:[]}};
    const many=!!quantity||input===all||/^(?:1|first|the first one|results|all)$/.test(input);
    if(!many&&!ordinal&&input!==single.toLowerCase()&&!/^(?:2|second|the second one|one result)$/.test(input))return null;
    if(!list.length||(!many&&count>list.length))return {clarification:{
      question:'There are only '+list.length+' results in this list. Which number would you like?',choices:[]}};
    const items=many?list.slice(0,count):[list[count-1]];
    const text=many?(count>list.length?'Only '+list.length+' results are available.':'Showing '+items.length+' results.'):'Here’s result number '+count+'.';
    return {action:{text,result:{...chart,items,offset:many?0:count-1,position:many?undefined:count-1}}};
  }
  function clarifySearch(q,previous,pending){
    if(typeof q!=='string')return null;
    if(anotherPick(q,previous))return {};
    const input=q.trim(), reply=input.toLowerCase().replace(/[.!?]+$/,'');
    const pick=reply.replace(/\s+/g,' ').replace(/^(?:(?:hey|revi|please|pls|plz|can u|can you|could you)[, ]+)+/,'')
      .replace(/(?:[, ]+(?:please|pls|plz|lah))+$/,'');
    const category=/\b(?:hentai|adult anime|animation|animated)\b/.test(pick)?'videos':
      /\b(?:porn|adult)\b/.test(pick)?'general':pending?.kind||previous?.kind;
    const choice=pick.replace(/^(?:i want|i need|i'd like|just show me|gimme) /,'').replace(/^(?:pick|choose) for me$/,'you pick').replace(/^(?:show|find|give|suggest|recommend|pick|choose|play)(?: me)? /,'')
      .replace(/\b(?:adult anime|hentai|porn|adult|animated|animation|videos?|clips?|movies?)\b/g,' ')
      .replace(/\s+/g,' ').trim();
    if(/^(?:just )?(?:anything(?: random| is fine| will do| you like)?|any(?: one| random)?|something random|(?:a |one )?random(?: one)?|surprise me|you (?:pick|choose|decide)(?: for me)?|whatever|up to you)$/.test(choice)){
      return {search:{kind:category?.startsWith('general')?'general':'videos',terms:'',random:true}};
    }
    const literal=input.match(/^(?:titled |called )?["“](.+?)["”][.!?]*$/i);
    if(literal&&category)return {search:{kind:category.startsWith('general')?'general':'videos',terms:literal[1]}};
    const search=searchRequest(input,previous);
    const ask=(kind,question,choices=[],terms='')=>({
      clarification:{question,choices},pending:{kind,terms}
    });
    if(!search&&pending){
      const {kind,terms}=pending;
      if(/^(?:cancel|never mind|nevermind|stop)$/.test(reply))
        return {clarification:{question:'Search cancelled.',choices:[]}};
      if(terms&&/^(?:browse topic|browse|topic|first|one|1|the first one)$/.test(reply))
        return {search:{kind,terms}};
      if(terms&&/^(?:specific title|title|second|two|2|the second one)$/.test(reply))
        return ask(kind,'What title should I look for?');
      if(input.length<=120&&!/[?]/.test(input)&&!explicit.test(input)&&
        !/^(?:show|search|find|play|open|save|download|help|more|next|previous|what|why|how|can|could|please|change|switch|new topic|hi|hello)\b/i.test(input))
        return {search:{kind,terms:input}};
    }
    if(!search||!['videos','general'].includes(search.kind))return {search};
    const {kind,terms}=search;
    if(terms&&/(?:["“]|\b(?:called|titled)\b)/i.test(input))return {search};
    if(!terms||/^(?:content|stuff|something|anything|some|any)$/i.test(terms))
      return ask(kind,'What title or topic should I look for?');
    if(!/\s/.test(terms)&&!/(?:["“]|\b(?:search|look up|called|titled)\b)/i.test(input))
      return ask(kind,'Do you want to browse this topic or find a specific title?',['Browse topic','Specific title'],terms);
    return {search};
  }
  function downloadRequest(q,chart,playing){
    if(typeof q!=='string')return null;
    const match=q.trim().match(/^(?:(?:please|revi|can you|could you) )*download(?:\s+(.+))?$/i);
    if(!match)return null;
    if(playing?.embed&&chart?.items.includes(playing)&&/^(?:it|this|that|this video|that video|the current video)[.!?]*$/i.test(match[1]||''))return {item:playing};
    const selected=libraryRequest('save '+(match[1]||''),chart||{items:[]});
    const only=chart?.items?.length===1&&/^(?:it|this|this video|video)?[.!?]*$/i.test(match[1]||'');
    return {item:only?chart.items[0]:selected?.item};
  }
  function plan(q, previous, lastQuestion, catalogue) {
    if (typeof q !== 'string') q = '';
    if (animeRequest(q)) catalogue=false;
    const {kind, previews, position} = catalogue ? lookup(q, previous) : {kind:'', previews:false, position:null};
    const toggle = /^(?:hide (?:images|previews|pictures)|text[- ]only|no images)[.!?]?$/i.test(q);
    const rank = kind || ((previews || toggle) && previous ? 'previous' : '');
    const explain = advice.test(q) || /\b(?:what (?:is|are)|who (?:is|are)|how do(?:es)?)\b/i.test(q);
    const size = explain ? 12 : window.reviModels?.task(q);
    const general = previous?.kind?.startsWith('general') && !explicit.test(q) && !/animated|animation/i.test(q);
    const route = general && kind === 'weekly' ? 'general-weekly' : general && kind === 'videos' ? 'general' : kind;
    return {kind:route, previews, position, rank:route || rank, useModel:!rank || explain, size};
  }
  function infoQuestion(q) {
    return /^(?:why|how|what\s+(?:is|are|does)|who\s+(?:is|are)|is|are|can|should|explain|describe|compare|tell me about)\b/i.test(q.trim()) &&
        !/\b(?:show|list|find|play|open|browse|search)\b/i.test(q);
  }
  function rankIntent(q) {
    if (/^animated videos?[.!?]*$/i.test(q)) return 'videos';
    if (/^general videos?[.!?]*$/i.test(q)) return 'general';
    if (/^got\s+hentai\s+videos?\s+bo[?.!]*$/i.test(q.trim())) return 'videos';
    const direct = /^(?:(?:can|could|would) you |please |revi )*(?:show|find|get|give|play|list)(?: me)?\b/i.test(q) &&
      /\b(?:videos?|clips?|movies?|films?|porn\s*stars?)\b/i.test(q) && explicit.test(q);

    if (/\b(?:weekly|this week)\b/i.test(q) && !/performer|actress|star/i.test(q)) return /\bporn\b|adult videos?/i.test(q) && !/hentai/i.test(q) ? 'general-weekly' : 'weekly';
    if (!direct && !/\b(top|best|most|popular|trending|recommend\w*|ranking\w*|everyone|watch|watched|suggest\w*|weekly|hot|this week)\b/i.test(q)) return '';
    if (/\b(performers?|actress(?:es)?|porn\s*stars?|stars?)\b/i.test(q)) return 'people';
    if (explicit.test(q) && !/hentai|ggg-h|animation|animated|anime/i.test(q)) return 'general';
    if (/\b(week|weekly|trending)\b/i.test(q)) return 'weekly';
    if (/\b(hentai|ggg-h|animated|animation|adult anime|most watched|most popular)\b/i.test(q)) return 'videos';
    return '';
  }

  function lookup(q, previous) {
    if (typeof q !== 'string') q = '';
    if (infoQuestion(q)) return {kind:'', previews:false, position:null};
    const which = previous && !/\btop\s+[1-9]\d{0,2}\b/i.test(q) ? q.match(/\b(first|second|third|fourth|fifth|[1-9]\d{0,2})\b/i) : null;
    const previews = /\b(?:images?|photos?|pictures?|pics?|thumbnails?|previews?|covers?)\b/i.test(q) &&
      !/\b(?:without|no|hide|skip|don't|do not)\b/i.test(q) || !!(previous && which && /\bshow\b/i.test(q));
    let kind = rankIntent(q);
    if (previews && !kind) {
      if (/\b(performers?|actress(?:es)?|porn\s*stars?)\b/i.test(q)) kind = 'people';
      else if (explicit.test(q) || !previous) kind = /hentai|ggg-h/i.test(q) ? 'videos' : 'general';
    }
    const index = which ? ['first','second','third','fourth','fifth'].indexOf(which[1].toLowerCase()) : -1;
    return {kind, previews, position: which && previews ? (index >= 0 ? index : Number(which[1])-1) : null};
  }

  // Match printed ranks first. Spoken ordinals refer to the visible page.
  function visibleItem(chart,token){
    const items=chart?.items || [];
    const rank=Number(token);
    if(!rank)return items['first second third fourth fifth one two three four five'.split(' ').indexOf(token)%5];
    const start=chart?.position ?? chart?.offset ?? 0;
    return items[rank-1-start] ?? items[rank-1];
  }
  // Keep unseen candidates out of saved chat, visible rankings and model context.
  const unseen=new WeakMap();
  function anotherPick(q,chart){
    if(!chart?.random)return false;
    const t=q.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!?]+$/,'')
      .replace(/^(?:(?:hey|revi|please|pls|can you|could you|can u)[, ]+)+/,'')
      .replace(/(?:[, ]+(?:please|pls|lah))+$/,'');
    return /^(?:(?:show|give|find|pick|choose)(?: me)? )?(?:another|one more|another (?:random )?(?:one|pick|video|clip)|a different (?:one|pick|video|clip)|something else|surprise me again|pick again|reroll|next one)$/.test(t);
  }
  function browse(q, previous) {
    if(typeof q!=='string')return null;
    if (!previous?.pool) return null;
    if(anotherPick(q,previous)){
      const items=unseen.get(previous);
      if(!items?.length)return {text:'No more unique picks in this batch. Start a new search for more.'};
      return {text:'Here’s another pick.',result:firstPage({items},previous.kind,true)};
    }
    const t = q.trim().toLowerCase().replace(/[.!?]+$/, '').replace(/^(?:please |can you )+/, '');
    const selection=t.replace(/^(play|open|watch) (?:the )?(?:video|clip|result) (?:number )?/,'$1 ').replace(/^show (?:me )?(?:videos? )?like (?:number )?/,'more like ');
    const match = selection.match(/^(open|play|watch|more like|show me more like|i like|similar to) (?:the |number |#)?(first|second|third|fourth|fifth|one|two|three|four|five|[1-9]\d{0,2})(?: one| result| video)?$/);
    const {pool,offset,items} = previous;
    let ordered = pool, start = 0, note = previous.note, text;
    const page=t.match(/^(?:(?:go to|show) )?(?:results? )?page ([1-9]\d{0,5})$/);
    if(page){
      start=(Number(page[1])-1)*5;
      if(start>=pool.length)return {text:'Choose a page from 1 to '+Math.ceil(pool.length/5)+'.'};
      text='Showing results '+(start+1)+'–'+Math.min(start+5,pool.length)+' of '+pool.length+'.';
    } else if (match) {
      const item = visibleItem(previous,match[2]);
      if (!item) return {text:'Choose a number from the current list.'};
      if (['open','play','watch'].includes(match[1])) return {text:item.embed ? 'Playing in Revi.' : 'Use this link if the tab didn’t open.', open:item};
      const terms = row => new Set((row.title || '').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter(w=>!['the','and','for','with','from','video','part'].includes(w)));
      const liked = terms(item);
      const score = row => [...terms(row)].filter(w=>liked.has(w)).length;
      ordered = pool.filter(row=>row!==item && score(row)).sort((a,b)=>score(b)-score(a));
      note = 'Sorted by shared title words. Matches are approximate.';
      text = 'These titles have words in common with your pick.';
    } else if (/^(?:(?:show|give|find) (?:me )?)?(shorter|longer|shortest|longest|most viewed)(?: ones| results| videos| picks)?$/.test(t)) {
      const field = t.includes('viewed') ? 'views' : 'seconds';
      const direction = t.includes('short') ? 1 : -1;
      ordered = pool.filter(row=>Number.isFinite(row[field])).sort((a,b)=>direction*(a[field]-b[field]));
      note = field === 'views' ? 'Sorted by lifetime views.' : 'Sorted by duration.';
      text = 'Here are the ' + (field === 'views' ? 'most viewed' : direction === 1 ? 'shortest' : 'longest') + ' results in this group.';
    } else if (/^(?:(?:show|give) (?:me )?)?(?:more|next|next page|next five|next 5|more results|more like these)$/.test(t)) {
      start = offset + (previous.items?.length || 5); text = 'Here are the next results.';
      if (start >= pool.length) return {text:'That’s the end of this group.'};
    } else if (/^(?:go back|previous|previous five|previous results)$/.test(t)) {
      start = Math.max(0, offset - 5); text = 'Here are the earlier results.';
    } else if (/^(?:reset order|original order|source order)$/.test(t)) {
      ordered = previous.original; note = previous.originalNote; text = 'Back to the original chart.';
    } else return null;
    if (!ordered.length) return {text:'No matching data in this group. Try another pick.'};
    return {text, result:{...previous,position:undefined,pool:ordered,offset:start,items:ordered.slice(start,start+5),note}};
  }
  function firstPage(chart, kind, random=false) {
    const candidates=chart.items;
    if(random&&chart.items.length){
      const item=chart.items[Math.floor(Math.random()*chart.items.length)];
      chart={...chart,items:[item],label:'Random pick',note:'One random pick.',random:true};
    }
    const page={...chart,kind,original:chart.items,originalNote:chart.note,pool:chart.items,offset:0,items:chart.items.slice(0,5)};
    if(random&&candidates.length){
      const key=row=>row.embed||row.href||row.id||row.title||row.label||row;
      const selected=key(page.items[0]);
      unseen.set(page,candidates.filter(row=>key(row)!==selected));
    }
    return page;
  }
  // Presentation is independent of whether a message requested a new search.
  function showCards(q, enabled = true) {
    if (/\b(?:text[- ]only|(?:no|hide|skip|without|don’t show|don't show|do not show) (?:any )?(?:images?|pictures?|previews?|photos?|thumbnails?))\b/i.test(q)) return false;
    return /\b(?:images?|pictures?|previews?|photos?|thumbnails?|pics?|covers?)\b/i.test(q) || enabled;
  }

  function clarifyRequest(q, chart, pending) {
    if(typeof q!=='string')return null;
    const t = q.toLowerCase().trim().replace(/[.!?]+$/, '').replace(/^(?:please |can you )+/, '');
    if(anotherPick(q,chart))return null;
    const number = /^(?:the |number )?(first|second|third|fourth|fifth|one|two|three|four|five|[1-9]\d{0,2})(?: one)?$/.exec(t);
    if (pending && number) {
      const n = Number(number[1]) || 1 + 'first second third fourth fifth one two three four five'.split(' ').indexOf(number[1]) % 5;
      if (pending[n-1]) return {answer:pending[n-1]};
    }
    if (/^(?:different category|change category|something else|other category|different videos)$/.test(t)) {
      return {question:'What kind of results would you like?',choices:['Animated videos','General videos','Popular performers']};
    }
    if (chart?.note && /^(?:similar(?: picks| ones| videos)?|more like (?:that|this|it)|play (?:it|one|that)|open (?:it|one|that))$/.test(t)) {
      const play = /^(play|open)/.test(t);
      return {question:play ? 'Which number should I play?' : 'Which result should I use as a starting point?',
        choices:chart.items.map((_,i)=>(play?'Play ':'More like ')+(i+1)),keep:true};
    }
    if (!/^(?:(?:show|give|find|suggest|recommend)(?: me)? )?(?:more stuff|some stuff|something|anything|other stuff|what else|anything else|some more|more options|more things|more videos|18\s*(?:\+|plus)|nsfw|adult (?:content|media))$/.test(t)) return null;
    if (!chart?.note) return nextStep(null);
    const more = chart.offset + (chart.items?.length || 5) < chart.pool.length;
    const choices = [more ? 'Next page' : chart.offset ? 'Previous results' : 'Weekly picks'];
    if (chart.kind !== 'people') choices.push('Similar picks');
    choices.push('Different category');
    return {question:'What would you like next — '+choices.slice(0,-1).join(', ').toLowerCase()+' or a different category?',choices};
  }

  function nextStep(chart) {
    if(chart?.random)return unseen.get(chart)?.length
      ? {question:'Want another pick?',choices:['Another one','Different category']}
      : {question:'Want to try a different category?',choices:['Different category']};
    if (!chart?.note) return {
      question:'Would you like the most watched videos, weekly picks, or popular performers?',
      choices:['Most watched','Weekly picks','Popular performers']
    };
    const more = chart.offset + (chart.items?.length || 5) < chart.pool.length;
    const choices = more ? ['Show more'] : chart.offset ? ['Previous results'] : [];
    const sorted = chart.pool !== chart.original;
    if (sorted) choices.push('Original order');
    if (chart.kind === 'people') {
      choices.push('Most watched','Weekly picks');
      return {question:more ? 'Would you like more performers or video picks?' : 'Which video chart would you like to see next?',choices};
    }
    if (chart.pool.some(row=>row.seconds)) choices.push('Shorter ones','Longer ones');
    choices.push('Most viewed','Popular performers');
    return {question:sorted ? 'How would you like to refine these picks?' :
      more ? 'Would you like more results or a different order?' : 'What would you like to explore next?',choices:choices.slice(0,3)};
  }

  // Only act on an unambiguous entry from this conversation.
  function libraryRequest(q, chart) {
    if(typeof q!=='string')return null;
    const clean = s => s.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    let t = clean(q).replace(/^(?:(?:please|revi|can you|could you|would you) )+/,'');
    const add = /^(?:add|put)\b/.test(t) && /\blibrary\b/.test(t);
    if (!add && !(/^save\b/.test(t) && (chart || /\blibrary\b/.test(t)))) {
      if (/\b(?:saved|save|added|add)\b/.test(t) && /\blibrary\b/.test(t)) return {};
      return null;
    }
    t = t.replace(/^(save|add|put)\b/,'').replace(/\b(?:(?:to|in|into) )?(?:my |the )?library\b/,'').trim().replace(/^for /,'');
    const pos = t.match(/^(?:the )?(?:video |result |number )?(first|second|third|fourth|fifth|one|two|three|four|five|[1-9]\d{0,2})(?: one| video| result)?$/);
    if (pos) {
      return {item:visibleItem(chart,pos[1])};
    }
    const matches = (chart?.pool || []).filter(row=>row.title && clean(row.title)===t);
    return {item:matches.length===1 ? matches[0] : undefined};
  }

  const wantsGuide = q => typeof q === 'string' && /^(?:help|media help|what (?:can (?:i|you|u) do|i can do)(?: here| for me)?|how can you help)[?.!]*$/i.test(q.trim());
  function mediaGuide(box, result, follow, list, session = {}) {
    const make=(parent,tag,text,cls)=>{
      const el=document.createElement(tag);
      if(cls)el.className=cls;
      if(text)el.textContent=text;
      parent.append(el);
      return el;
    };
    const button=(parent,label,run)=>{
      const b=make(parent,'button',label,'chip noe-chip');
      b.type='button';b.onclick=run;
      return b;
    };
    const panel=make(box,'div','','rv-guide');
    panel.addEventListener('click',event=>event.stopPropagation());
    const rows=result?.pool || [];
    const start=result?.offset || 0, end=start+(result?.items?.length || 0);
    const bar=make(panel,'div','','rv-guide-row');
    if(list && rows.length && result.position==null){
      make(bar,'strong',(start+1)+'–'+end+' of '+rows.length);
      if(start)button(bar,'Previous',()=>follow('Previous results'));
      if(end<rows.length)button(bar,'Next',()=>follow('Show more'));
    }
    if(list && rows.length && result.position!=null){
      make(bar,'strong','Result '+(result.position+1)+' of '+rows.length);
      button(bar,'Back to list',()=>follow('Results page '+(Math.floor(result.position/5)+1)));
    }
    if(list?.classList.contains('noe-gallery')){
      list.classList.toggle('rv-compact',!!session.compact);
      const toggle=button(bar,session.compact?'Show previews':'Hide previews',()=>{
        const hidden=session.compact=list.classList.toggle('rv-compact');
        if(!hidden)for(const img of list.querySelectorAll('img[data-preview]')){
          img.src=img.dataset.preview;
          delete img.dataset.preview;
        }
        toggle.textContent=hidden?'Show previews':'Hide previews';
        session.onPreviewChange?.();
      });
    }
    if(!bar.childElementCount)bar.remove();
    if(list)return;
    const details=make(panel,'details');
    make(details,'summary','What I can do');
    details.open=true;
    const form=make(details,'form','','rv-guide-search');
    form.setAttribute('role','search');
    const category=make(form,'select');
    category.setAttribute('aria-label','Video category');
    for(const [value,label] of [['videos','Animation'],['general','Live action']]){
      make(category,'option',label).value=value;
    }
    category.value=(result?.kind || session.guideSearch?.kind || '').startsWith('general')?'general':'videos';
    const input=make(form,'input');
    input.type='search';
    input.placeholder='Title or keyword';
    input.setAttribute('aria-label',input.placeholder);
    input.autocomplete='off';
    input.spellcheck=false;
    input.maxLength=120;
    input.required=true;
    input.value=session.guideSearch?.terms || '';
    input.oninput=()=>input.setCustomValidity('');
    const submit=make(form,'button','Search','chip noe-chip');
    submit.type='submit';
    form.onsubmit=event=>{
      event.preventDefault();
      event.stopPropagation();
      const terms=input.value.trim().replace(/\s+/g,' ');
      if(!terms){
        input.setCustomValidity('Enter a title or keyword.');
        input.reportValidity();
        return;
      }
      follow('Find '+terms,{kind:category.value,terms});
    };
    make(details,'p','Search sends your keywords to the online catalogue.');
    const group=(title,choices)=>{
      make(details,'strong',title);
      const row=make(details,'div','','rv-guide-row');
      for(const [label,command] of choices)button(row,label,()=>follow(command));
    };
    if(rows.length>5){
      make(details,'strong','Jump to results');
      const jump=make(details,'form','','rv-guide-search');
      const range=make(jump,'select');
      range.setAttribute('aria-label','Result range');
      for(let i=0;i<rows.length;i+=5){
        make(range,'option',(i+1)+'–'+Math.min(i+5,rows.length)).value=String(i/5+1);
      }
      range.value=String(Math.floor(start/5)+1);
      const go=make(jump,'button','Go','chip noe-chip');
      go.type='submit';
      jump.onsubmit=event=>{
        event.preventDefault();
        event.stopPropagation();
        follow('Results page '+range.value);
      };
    }
    group('Browse',[['Animation','Animated videos'],['Live action','General videos'],['Performers','Popular performers']]);
    if(rows.length){
      const choices=[];
      if(rows.some(r=>r.seconds>0))choices.push(['Shortest','Shorter ones'],['Longest','Longer ones']);
      if(rows.some(r=>Number.isFinite(r.views)))choices.push(['Most viewed','Most viewed']);
      if(result.original?.length && rows!==result.original)choices.push(['Original order','Original order']);
      if(choices.length)group('Sort results',choices);
      if(rows.length>5){
        const sizes=[5,10,25,50,100].filter(n=>n<rows.length);
        sizes.push(rows.length);
        group('Show from the start',sizes.map(n=>[n===rows.length?'All '+n:String(n),'Show '+n+' results']));
      }
    }
    if(result?.items?.some(r=>r.embed)){
      const n=(result.position ?? start)+1;
      make(details,'p','Use a card number to ask “Play '+n+'” or “More like '+n+'”. Save and download options appear when available.');
      if(rows.length>5)make(details,'p','Ask for “Result #'+(start+1)+'” to see one match.');
    }
    make(details,'p','Type “End chat” to leave this conversation.');
  }
  function playerNavigation(parent,items,item,select,cls,chart){
    let index=items?.indexOf(item) ?? -1;
    if(index<0)return;
    const neighbor=step=>{
      for(let i=index+step;i>=0&&i<items.length;i+=step){
        if(httpsUrl(items[i]?.embed))return i;
      }
      return -1;
    };
    if(neighbor(-1)<0&&neighbor(1)<0)return;
    const nav=document.createElement('nav'), count=document.createElement('span');
    nav.setAttribute('aria-label','Video results');
    count.setAttribute('role','status');
    const control=(label,step)=>{
      const button=document.createElement('button');
      button.type='button';button.className=cls;button.textContent=label;
      button.onclick=()=>{
        const target=neighbor(step);
        if(target<0)return;
        index=target;
        select(items[index]);
        update();
        if(button.disabled)(step===1?prev:next).focus({preventScroll:true});
      };
      return button;
    };
    const prev=control('Previous',-1),next=control('Next',1);
    function update(){
      prev.disabled=neighbor(-1)<0;
      next.disabled=neighbor(1)<0;
      count.textContent=((chart?.offset || 0)+index+1)+' of '+(chart?.pool?.length || items.length);
    }
    update();
    nav.append(prev,count,next);
    parent.append(nav);
  }

  function renderList(box, result, previews = true, play, save, download, follow, session) {
    const list = document.createElement('ol');
    list.className = previews ? 'noe-results noe-gallery' : 'noe-results';
    for (const [index,item] of result.items.entries()) {
      const li = document.createElement('li'), a = document.createElement('a');
      if (item.embed) {
        a.href = '#noe'; a.setAttribute('aria-haspopup','dialog');
        a.onclick = e => { e.preventDefault(); play(item); };
      } else {
        const href = httpsUrl(item.href);
        if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      }
      if (!previews) {
        a.textContent = item.label;
        li.append(a);
      } else {
        const add = (parent, cls, value) => {
          const el = document.createElement('span');
          el.className = cls; el.textContent = value; parent.append(el);
          return el;
        };
        const number = (result.position ?? ((result.offset || 0) + index)) + 1;
        a.setAttribute('aria-label', (item.embed ? 'Play ' : 'Open ') + number + '. ' + item.label + (item.embed ? ' in Revi' : ' in a new tab'));
        a.title = item.title || item.label;
        const fallback = add(a,'noe-missing','Open result');
        if (item.image) {
          const img = document.createElement('img');
          img.alt = ''; img.referrerPolicy = 'no-referrer'; img.loading = 'lazy';
          img.onerror = () => img.remove();
          img.onload = () => fallback.remove();
          if(session?.compact && follow)img.dataset.preview=item.image;
          else img.src=item.image;
          a.append(img);
        }
        add(a,'noe-rank',String(number));
        add(a,item.embed ? 'noe-play' : 'noe-external','');
        if (item.seconds) add(a,'noe-duration',Math.floor(item.seconds/60)+':'+String(item.seconds%60).padStart(2,'0'));
        const caption = document.createElement('div');
        add(caption,'noe-title',item.title || item.label);
        if (Number.isFinite(item.views)) add(caption,'noe-views',item.views.toLocaleString('en-US')+' views');
        if (item.embed && !item.playOnly && (save||download)) {
          const button = document.createElement('button');
          button.type = 'button'; button.className = 'noe-chip noe-save';
          button.textContent = 'Save to Library';
          button.setAttribute('aria-label','Save '+item.title+' to Library');
          button.onclick = () => save(item);
          if(save)caption.append(button);
          if(download){
            const get=button.cloneNode(false);
            get.textContent='Download';
            get.setAttribute('aria-label','Download '+item.title);
            get.onclick=()=>download(item);
            caption.append(get);
          }
        }
        li.append(a,caption);
      }
      list.append(li);
    }
    if (follow && result.items.length) mediaGuide(box,result,follow,list,session);
    box.append(list);
    if (result.note) {
      const note = document.createElement('p');
      note.className = 'noe-src'; note.textContent = result.note; box.append(note);
    }
  }

  // A provider search can contain unrelated uploads with a single generic tag.
  function animationMatch(video, mixed) {
    const title = video.title;
    const tags = typeof video.keywords === 'string' ? video.keywords : '';
    const metadata = title+' '+tags;
    if (mixed.test(metadata) || /\b(?:real[ -]?person|live[ -]?cam|camgirl|amateur|interview|reaction|behind the scenes|deepfake|casting|roleplay|uncensored leaks?)\b/i.test(metadata)) return false;
    const style = /\b(?:2[ -]?d|anime|hand[ -]?drawn|animated|animation|cartoons?)\b/i;
    return /\b(?:anime|hentai)\b/i.test(metadata) && style.test(metadata) &&
      (style.test(title) || /\b(?:hentai|ova)\b/i.test(title) ||
       (/\b(?:episode|ep)\s*\d+/i.test(title) && /\banime\b/i.test(tags)));
  }

  async function reviRanking(kind,signal,source,terms=''){
    const {base,readPage,browserPage,parsePage}=source;
    if(kind==='unknown')return {items:[],label:'I cannot search that site or link. No other catalogue was used.'};
    if(kind==='site-info')return {items:[],label:siteName+' is an adult video site with categories and keyword search.'};
    if(kind==='site-video')return {site:siteName,label:'Video from '+siteName,items:[siteItem(terms,'Play video on '+siteName,'')],note:'Playback only'};
    if(kind==='site')return siteResults(terms,signal,source);
    if(kind==='people'){
      const url=base+'pornstar-list/female/';
      const parse=doc=>{
        const rows=[];
        for(const card of doc.querySelectorAll('.mbprofile')){
          const anchor=card.querySelector('a[href^="/pornstar/"]'),rank=Number(card.querySelector('.mbrank')?.textContent);
          const name=card.querySelector('.mbtit')?.textContent.trim(),path=anchor?.getAttribute('href');
          if(rank!==rows.length+1||!name||!/^\/pornstar\/[\w-]+\/$/.test(path))continue;
          rows.push({label:name,image:source.image(card.querySelector('img')?.getAttribute('src')),href:new URL(path,base).href});
          if(rows.length===20)break;
        }
        if(!rows.length)throw Error();
        return rows;
      };
      try{
        const items=await readPage(url,10000,async r=>parse(await browserPage(r)),html=>parse(parsePage(html)),{background:true});
        return {label:'p1 · Popular female performers',items,note:'Ranked by p1. Personal preferences vary.'};
      }catch{
        return {label:'I could not verify the chart here. Open it directly or check your hosted connection.',items:[{label:'View the p1 performer chart',href:url}]};
      }
    }
    const weekly=kind.endsWith('weekly'), animated=!kind.startsWith('general');
    const items=[],seen=new Set(), timeout=AbortSignal.any([signal,AbortSignal.timeout(15000)]);
    for(let page=1;page<=(animated?3:1)&&items.length<videoLimit;page++){
      const url=new URL('api/v2/video/search/',base);
      url.search=new URLSearchParams({query:terms?(animated?'hentai ':'')+terms:animated?(page===1?'hentai anime':'hentai'):'all',page:animated&&!terms?Math.max(1,page-1):page,per_page:videoLimit,order:weekly?'top-weekly':'most-popular',format:'json'});
      let data;
      try {
        const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:timeout});
        if(!r.ok)throw Error();
        data=await r.json();
      } catch(error) {
        if(animated && page===1 && !timeout.aborted)continue;
        if(!items.length || signal.aborted)throw error;
        break;
      }
      for(const v of data.videos){
        if(typeof v.id!=='string'||!/^[a-z0-9]{5,32}$/i.test(v.id)||seen.has(v.id)||typeof v.title!=='string'||!v.title.trim())continue;
        if(terms){
          const metadata=(v.title+' '+(v.keywords||'')).normalize('NFKC').toLowerCase();
          if(!terms.normalize('NFKC').toLowerCase().split(/\s+/).every(word=>metadata.includes(word)))continue;
        }
        if(animated && !animationMatch(v,source.mixed))continue;
        seen.add(v.id);
        const views=Number(v.views),label=v.title.trim().slice(0,120);
        const seconds = Number(v.length_sec) > 0 ? Number(v.length_sec) : undefined;
        const duration = seconds ? ' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0') : '';
        items.push({title:label,seconds,views,image:source.image(v.default_thumb?.src),label:label+duration+(Number.isFinite(views)?' · '+views.toLocaleString('en-US')+' total views':''),embed:base+'embed/'+v.id+'/'});
        if(items.length===videoLimit)break;
      }
      if(terms&&page>=Number(data.total_pages))break;
      if(page>1 && (!data.videos.length || page-1>=Number(data.total_pages)))break;
    }
    if(terms&&!items.length)return {label:'No matching videos found. Try a shorter title or another keyword.',items:[]};
    if(animated && !items.length)return {label:'No clear animation matches were found. Try another chart.',items:[]};
    if(!items.length)throw Error();
    return {label:'p1 · '+(weekly?'Weekly picks':'Most popular'),items,note:'Source order. View counts cover all time.'};
  }

  window.reviSession = { playerNavigation, wantsGuide, mediaGuide, animeRequest, siteLink, clarifyCount, clarifySearch, searchRequest, downloadRequest, explicit, libraryRequest, plan, lookup, animationMatch, clarifyRequest, showCards, nextStep, firstPage, browse, renderList, ranking: reviRanking };
})();
