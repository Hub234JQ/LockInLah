// In-memory replies are isolated from Revi's saved chat, narration and study context.
(function () {
  const explicit = /(?:^|\W)18\s*(?:\+(?!\s*\d)|plus\b(?!\s*\d))|\b(?:hentai|ggg-h|nsfw|porn(?:ography|ographic|stars?|hub)?|adult[- ](?:media|content|entertainment|animation|anime|movies?|videos?|films?|stars?|performers?|actress(?:es)?))\b/i;
  const advice = /\b(?:recommend\w*|suggest\w*|picks?|prefer\w*|which|why|similar|worth|should i|tell me about|explain|describe|compare)\b/i;
  function plan(q, previous, lastQuestion, catalogue) {
    const {kind, previews, position} = catalogue ? lookup(q, previous) : {kind:'', previews:false, position:null};
    const rank = kind || (previews && previous ? 'previous' : '');
    const explain = advice.test(q) || /\b(?:what (?:is|are)|who (?:is|are)|how does)\b/i.test(q);
    const size = explain ? 12 : window.reviModels?.task(q, lastQuestion);
    const general = previous?.kind?.startsWith('general') && !explicit.test(q) && !/animated|animation/i.test(q);
    const route = general && kind === 'weekly' ? 'general-weekly' : general && kind === 'videos' ? 'general' : kind;
    return {kind:route, previews, position, rank:route || rank, useModel:!rank || explain, size};
  }
  function rankIntent(q) {
    if (/\b(?:weekly|this week)\b/i.test(q) && !/performer|actress|star/i.test(q)) return /\bporn\b|adult videos?/i.test(q) && !/hentai/i.test(q) ? 'general-weekly' : 'weekly';
    if (!/\b(top|best|most|popular|trending|recommend\w*|ranking\w*|everyone|watch|watched|suggest\w*|weekly|hot|this week)\b/i.test(q)) return '';
    if (/\b(performers?|actress(?:es)?|porn\s*stars?|stars?)\b/i.test(q)) return 'people';
    if (explicit.test(q) && !/hentai|ggg-h|animation|animated|anime/i.test(q)) return 'general';
    if (/\b(week|weekly|trending)\b/i.test(q)) return 'weekly';
    if (/\b(hentai|ggg-h|animated|animation|adult anime|most watched|most popular)\b/i.test(q)) return 'videos';
    return '';
  }

  function lookup(q, previous) {
    const which = previous && !/\btop\s+[1-5]\b/i.test(q) ? q.match(/\b(first|second|third|fourth|fifth|[1-5])\b/i) : null;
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

  function renderList(box, result, previews) {
    const list = document.createElement('ol');
    list.className = 'noe-results';
    for (const item of result.items) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = item.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = item.label;
      if (previews) {
        const missing = document.createElement('small');
        missing.textContent = 'Preview unavailable';
        if (item.image) {
          const img = document.createElement('img');
          img.alt = ''; img.referrerPolicy = 'no-referrer'; img.loading = 'lazy';
          img.onerror = () => img.replaceWith(missing);
          img.src = item.image; a.prepend(img);
        } else a.prepend(missing);
      }
      li.append(a); list.append(li);
    }
    box.append(list);
    if (result.note) {
      const note = document.createElement('p');
      note.className = 'noe-src'; note.textContent = result.note; box.append(note);
    }
  }

  async function reviRanking(kind,signal,source){
    const {base,readPage,browserPage,parsePage}=source;
    if(kind==='people'){
      const url=base+'pornstar-list/female/';
      const parse=doc=>{
        const rows=[];
        for(const card of doc.querySelectorAll('.mbprofile')){
          const anchor=card.querySelector('a[href^="/pornstar/"]'),rank=Number(card.querySelector('.mbrank')?.textContent);
          const name=card.querySelector('.mbtit')?.textContent.trim(),path=anchor?.getAttribute('href');
          if(rank!==rows.length+1||!name||!/^\/pornstar\/[\w-]+\/$/.test(path))continue;
          rows.push({label:name,image:source.image(card.querySelector('img')?.getAttribute('src')),href:new URL(path,base).href});
          if(rows.length===5)break;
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
    const weekly=kind.endsWith('weekly'),url=new URL('api/v2/video/search/',base);
    url.search=new URLSearchParams({query:kind.startsWith('general')?'all':'hentai',page:1,per_page:20,order:weekly?'top-weekly':'most-popular',format:'json'});
    const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
    if(!r.ok)throw Error();
    const data=await r.json(),items=[],seen=new Set();
    for(const v of data.videos){
      if(!/^[a-z0-9]{5,32}$/i.test(v.id)||seen.has(v.id)||typeof v.title!=='string'||!v.title.trim())continue;
      seen.add(v.id);
      const views=Number(v.views),label=v.title.trim().slice(0,120);
      items.push({image:source.image(v.default_thumb?.src),label:label+(Number.isFinite(views)?' · '+views.toLocaleString('en-US')+' total views':''),href:base+'video-'+v.id+'/'});
      if(items.length===5)break;
    }
    if(!items.length)throw Error();
    return {label:'p1 · '+(weekly?'Weekly picks':'Most popular'),items,note:'Source order. View counts cover all time.'};
  }

  window.reviSession = { explicit, plan, lookup, renderList, ranking: reviRanking };
})();
