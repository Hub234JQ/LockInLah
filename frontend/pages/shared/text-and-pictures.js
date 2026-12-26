const MULTI=q=>Array.isArray(q.a);
const ansText=q=>MULTI(q)?q.a.map(i=>q.o[i]).join('; '):q.o[q.a];
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fmt=t=>esc(t).split(/(`[^`\n]+`)/g).map((p,i)=>i%2?'<code>'+p.slice(1,-1)+'</code>':p.replace(/(df|data|np|pd|plt|sns|X|y|airlines|banking|housing|model|lr_clf|tfidf_vect|scores|class_grades|a2|arr)(\[[^\]\n]*\]|\.[a-zA-Z_][\w.]*\([^()\n]*\))/g,m=>'<code>'+m+'</code>').replace(/(^|[\s(])\*\*(?=\S)([^*\n]*[^*\s])\*\*(?=$|[\s).,:;!?])/g,'$1<b>$2</b>')).join('');
const WEB_IMAGE_HOSTS=new Set(['upload.wikimedia.org','thumb.wikimedia.org','s4.anilist.co','media.kitsu.app','media.kitsu.io','api.openverse.org']);
const WEB_SOURCE_HOSTS=new Set(['en.wikipedia.org','commons.wikimedia.org']);
function allowedWebUrl(value,hosts){
  try{
    const url=new URL(value);
    return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&hosts.has(url.hostname)?url.href:'';
  }catch{return ''}
}
function cleanWebReference(value){
  if(!value||typeof value.title!=='string')return null;
  const source=allowedWebUrl(value.source,WEB_SOURCE_HOSTS);
  if(!source)return null;
  const image=allowedWebUrl(value.image,WEB_IMAGE_HOSTS),credit=allowedWebUrl(value.credit,WEB_SOURCE_HOSTS);
  return {title:value.title.slice(0,180),source,...(image&&credit?{image,credit}:{})};
}
function questionImage(q){
  const web=cleanWebReference(q.web);
  if(web?.image)return `<figure class="quiz-image"><img src="${esc(web.image)}" alt="Reference image for this question" loading="lazy" referrerpolicy="no-referrer"><figcaption><a href="${esc(web.credit)}" target="_blank" rel="noopener noreferrer">Image source and credit</a></figcaption></figure>`;
  /* web questions without a saved picture: find one online when shown.
     Anime topics use AniList (covers, characters, voice actors); then Wikipedia; then Openverse photos */
  const isWeb=web||/^W(EB|\d+)$/.test(q.l||'');
  if(!isWeb)return '';
  const text=String(q.q||'');
  const names=[];
  const quoted=/(?:^|\s)['"‘“]([^'"’”]{3,80})['"’”]/.exec(text);
  if(quoted)names.push(quoted[1]);
  for(const m of text.matchAll(/([A-Z][\p{L}'’.-]+(?:\s+(?:no\s+|of\s+|the\s+)?[A-Z][\p{L}'’.-]+)+)/gu))if(!names.includes(m[1]))names.push(m[1]);
  const keywords=text.replace(/[?!.,]/g,' ').replace(/\b(who|what|which|when|where|why|how|is|was|are|were|the|a|an|of|in|did|does|do|this|that|these|those)\b/gi,' ').replace(/\s+/g,' ').trim().slice(0,120);
  const hint=/voice|actress|actor|seiyu|singer|director|composer|creator|author|illustrator|mangaka/i.test(text)?'staff':/character|protagonist|heroine|hero\b/i.test(text)?'character':'media';
  const tries=[];
  /* anime first for every web quiz: AniList, then Kitsu */
  /* shows: Kitsu first (real episode screenshots); people and characters: AniList first */
  const sites=hint==='media'?['k','a']:['a','k'];
  sites.forEach(x=>names.slice(0,2).forEach(n=>tries.push(x+':'+hint+':'+n)));
  names.slice(0,2).forEach(n=>tries.push('s:'+n));
  const m=web&&/^https:\/\/en\.wikipedia\.org\/wiki\/(.+)$/.exec(web.source);
  if(m){try{tries.push('t:'+decodeURIComponent(m[1]).replace(/_/g,' '))}catch{}}
  tries.push('s:'+keywords);
  tries.push('o:'+(names[0]||keywords));
  return `<figure class="quiz-image" data-wiki-img="${esc(JSON.stringify(tries))}" hidden></figure>`;
}
const httpsUrl=u=>{try{const x=new URL(u);return x.protocol==='https:'?x.href:''}catch{return ''}};
const wikiImgCache=new Map();
async function aniListImage(hint,name){
  const plain=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  return (await aniListFind(hint,name))||(plain!==name?aniListFind(hint,plain):null);
}
async function aniListFind(hint,name){
  const query=`query($s:String){m:Page(perPage:1){media(search:$s,isAdult:false){coverImage{large} siteUrl}} c:Page(perPage:1){characters(search:$s){image{large} siteUrl}} p:Page(perPage:1){staff(search:$s){image{large} siteUrl}}}`;
  const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query,variables:{s:name}}),signal:AbortSignal.timeout(10000),credentials:'omit'});
  const d=(await r.json())?.data||{};
  const m=d.m?.media?.[0],c=d.c?.characters?.[0],st=d.p?.staff?.[0];
  const pick={media:m&&{image:m.coverImage?.large,credit:m.siteUrl},character:c&&{image:c.image?.large,credit:c.siteUrl},staff:st&&{image:st.image?.large,credit:st.siteUrl}};
  const order=hint==='staff'?['staff','media','character']:hint==='character'?['character','media','staff']:['media','character','staff'];
  for(const k of order){const x=pick[k];const image=x&&allowedWebUrl(x.image,WEB_IMAGE_HOSTS);if(image&&!/default\.(jpg|png)/.test(image))return {image,credit:httpsUrl(x.credit)||'https://anilist.co'}}
  return null;
}
async function kitsuImage(hint,name){
  const get=async path=>(await (await fetch('https://kitsu.io/api/edge/'+path,{headers:{Accept:'application/vnd.api+json'},signal:AbortSignal.timeout(10000),credentials:'omit'})).json())?.data?.[0];
  const show=async()=>{for(const t of ['anime','manga']){const x=await get(t+'?'+new URLSearchParams({'filter[text]':name,'page[limit]':'1'}));const image=x&&allowedWebUrl(x.attributes?.posterImage?.large||x.attributes?.posterImage?.original,WEB_IMAGE_HOSTS);if(image){const credit=`https://kitsu.app/${t}/${encodeURIComponent(x.attributes.slug||x.id)}`;if(t==='anime'){try{const shot=await kitsuScene(x.id);if(shot)return {image:shot,credit}}catch{}}return {image,credit}}}return null};
  const person=async()=>{const x=await get('characters?'+new URLSearchParams({'filter[name]':name,'page[limit]':'1'}));const image=x&&allowedWebUrl(x.attributes?.image?.original,WEB_IMAGE_HOSTS);return image?{image,credit:'https://kitsu.app'}:null};
  return hint==='character'?(await person())||show():(await show())||person();
}
async function openverseImage(text){
  const r=await fetch('https://api.openverse.org/v1/images/?'+new URLSearchParams({q:text,page_size:'1',mature:'false'}),{signal:AbortSignal.timeout(10000),credentials:'omit'});
  const x=(await r.json())?.results?.[0];
  const image=x&&allowedWebUrl(x.thumbnail,WEB_IMAGE_HOSTS);
  return image?{image,credit:httpsUrl(x.foreign_landing_url)||'https://openverse.org'}:null;
}
function wikiImage(key){
  if(!wikiImgCache.has(key))wikiImgCache.set(key,(async()=>{
    const kind=key[0],text=key.slice(2);
    if(!text)return null;
    if(kind==='a'){const i=text.indexOf(':');return aniListImage(text.slice(0,i),text.slice(i+1))}
    if(kind==='k'){const i=text.indexOf(':');return kitsuImage(text.slice(0,i),text.slice(i+1))}
    if(kind==='o')return openverseImage(text);
    const url=new URL('https://en.wikipedia.org/w/api.php');
    url.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',prop:'pageimages',pilicense:'any',pithumbsize:'640',redirects:'1',
      ...(kind==='s'?{generator:'search',gsrsearch:text,gsrnamespace:'0',gsrlimit:'3'}:{titles:text})});
    const r=await fetch(url,{signal:AbortSignal.timeout(10000),credentials:'omit'});
    const pages=((await r.json())?.query?.pages||[]).sort((a,b)=>(a.index||0)-(b.index||0));
    for(const page of pages){
      const image=allowedWebUrl(page?.thumbnail?.source,WEB_IMAGE_HOSTS);
      if(image&&page.pageimage)return {image,credit:'https://en.wikipedia.org/wiki/File:'+encodeURIComponent(page.pageimage)};
    }
    return null;
  })().catch(()=>null));
  return wikiImgCache.get(key);
}
function fillWikiImages(){
  document.querySelectorAll('figure[data-wiki-img]').forEach(async fig=>{
    let tries=[];try{tries=JSON.parse(fig.dataset.wikiImg)}catch{}
    fig.removeAttribute('data-wiki-img');
    for(const key of tries){
      const img=await wikiImage(key);
      if(!fig.isConnected)return;
      if(!img)continue;
      fig.innerHTML=`<img src="${esc(img.image)}" alt="Reference image for this question" loading="lazy" referrerpolicy="no-referrer"><figcaption><a href="${esc(img.credit)}" target="_blank" rel="noopener noreferrer">Image source and credit</a></figcaption>`;
      fig.hidden=false;return;
    }
  });
}
new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes){
    if(node.nodeType===1&&node.isConnected&&(node.matches('figure[data-wiki-img]')||node.querySelector('figure[data-wiki-img]')))return fillWikiImages();
  }
}).observe(document.documentElement,{childList:true,subtree:true});
function questionSource(q){
  const web=cleanWebReference(q.web);
  return web?`<p class="mut">Source: <a href="${esc(web.source)}" target="_blank" rel="noopener noreferrer">${esc(web.title)}</a></p>`:'';
}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
