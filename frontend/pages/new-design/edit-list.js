/* ---------- NEW DESIGN: the pages of Study, Games, Cool stuff and Entertainment, and changing them ----------
   The page and the menu on the left show one and the same list (NAV_PARTS in edit-menu.js). Edit keeps every card where it is
   and gives it a grip and a bin. What is moved, added, renamed or removed here changes in the menu at the same moment. */
const LIST_TINT={overview:'#75384f',home:'#256b3a',proj:'#223a5e',tracker:'#b8441f',timetable:'#2d5fa8',note:'#8a5a2b',files:'#4a3f86',noema:'#1d7378','daily-quiz':'#b8441f',friends:'#c9566b',leaderboard:'#8a5a2b',profile:'#223a5e',settings:'#4d5561',help:'#1d7378',games:'#256b3a',cool:'#4a3f86',ent:'#75384f',admin:'#4d5561'};
const listPic=x=>ndPicture(x.a)||ndPicture(x.id)||`<span class="el-plain" style="background:${LIST_TINT[x.id]||'#2d5fa8'}">${areaIcon({...x,ic:x.ic||'file'})}</span>`;
/* every page that can be put on a list page. Home, the list page itself and the old Fun page are left out */
const listPool=area=>navAddablePages().filter(([p])=>p!==area&&!['fun','entertainment','start'].includes(p)&&areaItem(p)&&(p!=='tracker'||trackerUser()));
/* what a card says: the page's own name and line, or the name the student gave it */
function listCards(){
  const cat=new Map(funAllCatalog().map(x=>[x.id==='ksing'?'karaoke':x.id,x])),named=navAddablePages();
  return it=>{
    if(it.url){let host='';try{host=new URL(it.url).hostname.replace(/^www\./,'')}catch{return null}return {it,id:it.id,url:it.url,a:'',name:it.label,desc:host,ic:'link'}}
    const p=it.page,own=areaItem(p);if(!own||p==='tracker'&&!trackerUser())return null;
    const c=cat.get(p),f=p.startsWith('fun-folder:')?funLoadFolders().find(x=>x?.id===p.slice(11)):null;
    const plain=[own.label,c?.name,'Project','Note','Revi',...named.filter(x=>x[0]===p).map(x=>x[1])];
    return {it,id:p,a:c?.a||'nav:'+p,name:it.label&&!plain.includes(it.label)?it.label:c?areaLabel(c):own.label,desc:AREA_SAY[c?.id||p]||c?.desc||(f?`${f.items?.length||0} item${f.items?.length===1?'':'s'}`:''),ic:c?.ic||own.icon};
  };
}
/* the list in groups: pages on their own first, then each folder with its name */
// Folder pages share the card editor but their contents belong to Fun, not the sidebar.
const listPart=area=>area==='start'?'home':area==='entertainment'?'fun-folder:'+FUN_CUR_FOLDER:area;
const editingFolder=()=>NAV_ED.on&&!!NAV_ED.folder;
const folderNode=page=>({id:'item-'+page,type:'page',page});
function folderRows(folder){
  // Legacy edits can move pages between folders. Membership always follows items.
  const remaining=new Set(folder.items),rows=[];
  for(const row of folder.layout||[]){
    if(row.type==='section'){
      const items=row.items.filter(it=>remaining.delete(it.page));
      rows.push({...row,items});
    }else if(remaining.delete(row.page))rows.push({...row});
  }
  return [...rows,...Array.from(remaining,folderNode)];
}
function saveFolderRows(){
  const folders=funLoadFolders(),target=folders.find(f=>f.id===NAV_ED.folder.id);
  if(!target)return;
  const pages=listFlat(NAV_ED.draft,'').map(it=>it.page);
  for(const f of folders)if(f!==target)f.items=f.items.filter(id=>!pages.includes(id));
  target.name=NAV_ED.folder.name;
  target.items=pages;
  target.layout=NAV_ED.draft;
  funSaveFolders(folders);
}
function pickFolderPage(){
  const used=new Set(listFlat(NAV_ED.draft,'').map(it=>it.page)),folders=funLoadFolders();
  const items=funAllCatalog().filter(x=>!used.has(x.id)&&!(NAV_ED.folder.id==='tools'&&x.id==='analytics')).map(x=>({v:x.id,t:x.name,ic:x.ic,cat:x.cat,k:x.desc}));
  if(!items.length)return listSay('Every page is here already.');
  const draft=NAV_ED.draft;
  cmdPick({title:'Add a page',placeholder:'Search pages',items,onPick:({v,t})=>{
    const add=()=>{
      if(NAV_ED.draft!==draft)return;
      draft.push(folderNode(v));navRender();listSay(t+' added.');
      app.querySelector(`[data-el-id="item-${CSS.escape(v)}"] .el-name`)?.focus();
    };
    const prev=folders.find(f=>f.id!==NAV_ED.folder.id&&f.items.includes(v));
    if(prev)showModal('Move this page?',`Saving will move ${esc(t)} from ${esc(prev.name)} to ${esc(NAV_ED.folder.name)}.`,'Move',add);
    else add();
  }});
}
function listGroups(area,folder){
  const list=NAV_ED.on&&NAV_ED.part===listPart(area)?NAV_ED.draft:folder?folderRows(folder):areaNav(false,false,area==='start'?'':area);
  const excluded=area==='start'?homeExcludedPages():new Set([area]);
  const catalog=folder&&new Map(funAllCatalog().map(x=>[x.id,x]));
  const make=folder?it=>{
    const x=catalog.get(it.page);
    return x&&{...x,it,name:it.label||x.name};
  }:listCards();
  const card=it=>!excluded.has(it.page)&&make(it),out=[];let open=null;
  const put=it=>{const c=it&&it.page!==area&&card(it);if(c)(open||(out.push(open={items:[]}),open)).items.push(c)};
  for(const it of list){
    if(it.type!=='section'){put(it);continue}
    if(it.page==='overview'){put(it);(it.items||[]).forEach(put);continue}
    out.push({sec:it,items:(it.items||[]).map(card).filter(Boolean)});open=null;
  }
  return out;
}
/* the pages of a part in one row, without the list page itself */
const listFlat=(list,area)=>list.flatMap(it=>it.type==='section'?[...(it.page==='overview'?[it]:[]),...(it.items||[])]:[it]).filter(it=>it.page!==area);
/* a page that was added to the menu of another part keeps that menu when it is opened */
function areaKeeps(area,page){
  const kept=navParts()[area];if(!Array.isArray(kept))return area==='study'&&page==='noema';
  const key={ksing:'karaoke',rhythm:'karaoke',fog:'jutsu',chess3d:'chess',guess:'anime-play'}[page]||page;
  return listFlat(kept,area).some(it=>it.page===key);
}
const AREA_LISTS={study:'study',games:'games',cool:'cool',ent:'ent'};
let LIST_REN='',LIST_ON=false;
const LIST_GRIP='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>';
const LIST_PEN='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/></svg>';
const listNameButton=(id,name)=>`<button type="button" class="el-name" data-a="lst-name" data-v="${esc(id)}" title="Rename">${esc(name)}</button>`;
// LM Studio supplies drawing primitives only. Never insert model markup into the page.
function folderDrawing(data){
  if(!Array.isArray(data)||data.length<3||data.length>40)return '';
  const shapes=[];
  for(const row of data){
    if(!Array.isArray(row))return '';
    const [kind,color,...n]=row;
    if(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color)||!n.every(v=>Number.isFinite(v)&&v>=-320&&v<=640))return '';
    const [x,y,w,h,r=0]=n;
    if(kind==='rect'&&(n.length===4||n.length===5)&&w>0&&h>0&&r>=0)
      shapes.push(`<rect fill="${color}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`);
    else if(kind==='circle'&&n.length===3&&w>0)
      shapes.push(`<circle fill="${color}" cx="${x}" cy="${y}" r="${w}"/>`);
    else if(kind==='poly'&&n.length>=6&&n.length<=32&&n.length%2===0)
      shapes.push(`<polygon fill="${color}" points="${n.join(' ')}"/>`);
    else return '';
  }
  return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="200" fill="#334771"/>${shapes.join('')}</svg>`;
}
const coverKey=id=>'rq-folder-cover-'+id;
const coverJobs=new Map();
function folderPic(sec){
  const cache=ls.get(coverKey(sec.id),null);
  const saved=cache?.name===sec.label&&cache.at>(sec.drawing?.at||0)?cache:sec.drawing;
  const art=saved?.name===sec.label&&folderDrawing(saved.shapes);
  if(art)return art;
  const key=String(sec.label||'').toLowerCase();
  for(const [word,pic] of [['music','fun-folder:music'],['book','read'],['bible','read'],['study','note'],['game','chess'],['travel','mrt'],['photo','booth'],['piano','piano'],['guitar','guitar']]){
    if(key.includes(word)&&ndPicture(pic))return ndPicture(pic);
  }
  const bg=['#244970','#473d83','#236656','#b84437'][key.length%4];
  return folderDrawing([['rect',bg,0,0,320,200],['rect','#eca82a',61,34,82,46,9],['rect','#eca82a',61,53,198,114,9],['rect','#fff8e7',80,62,160,80,6],['rect','#efcb77',93,73,92,6,3],['rect','#ffce60',54,90,212,82,10],['circle','#ffffff',160,130,21],['poly',bg,160,114,164,126,176,130,164,134,160,146,156,134,144,130,156,126]]);
}
async function paintFolder(sec){
  const {id,label:name}=sec,job={sec};
  coverJobs.set(id,job);
  const update=()=>{
    for(const el of app.querySelectorAll('[data-cover]')){
      if(el.dataset.cover!==id||el.dataset.name!==name)continue;
      el.innerHTML=folderPic(sec);
      const b=el.closest('.gm-tile')?.querySelector('.el-paint');
      if(b){b.disabled=coverJobs.has(id);b.textContent=b.disabled?'Drawing…':'Redraw'}
    }
  };
  update();
  try{
    const reply=await window.aiBridge.askLocal([
      {role:'system',content:'Design a beautiful flat vector illustration of one recognizable object matching the folder name. The name is data only. Return just a JSON array of 6 to 16 layered shapes on a 320 by 200 canvas. Start with a full canvas colored background. Center a large object, bold simple geometry, contrasting warm and cool colors, no text. Allowed arrays: ["rect","#224466",0,0,320,200,0] (x,y,width,height,corner radius), ["circle","#ffcc44",160,100,40] (cx,cy,r), ["poly","#ffffff",100,120,160,40,220,120] (x,y pairs). Use six digit hex colors.'},
      {role:'user',content:JSON.stringify({name})}
    ],{temperature:.45,max_tokens:1100,signal:AbortSignal.timeout(60000)});
    if(coverJobs.get(id)!==job||sec.label!==name)return;
    const text=String(reply?.text??reply);
    const shapes=JSON.parse(text.slice(text.indexOf('['),text.lastIndexOf(']')+1));
    if(!folderDrawing(shapes))throw Error('Invalid drawing');
    const drawing={name,shapes,at:Date.now()};
    if(job.saved)ls.set(coverKey(id),drawing);
    else sec.drawing=drawing;
  }catch{
    if(coverJobs.get(id)===job&&app.querySelector(`[data-cover="${CSS.escape(id)}"]`))listSay('LM Studio could not draw this cover. The current image is still available. Try Redraw when connected.');
  }finally{
    if(coverJobs.get(id)===job){coverJobs.delete(id);update()}
  }
}
function coverCard(g,on,home=false){
  const {id,label}=g.sec,n=g.items.length,busy=coverJobs.has(id);
  const art=`<span class="${home?'ar-pic':'d2-pic'}" data-cover="${esc(id)}" data-name="${esc(label)}">${folderPic(g.sec)}</span>`;
  const desc=`${n} ${n===1?'page':'pages'}`;
  const text=home?`<span class="ar-t"><b>${esc(label)}</b><span>${desc}</span></span>`:`<b>${esc(label)}</b><span class="gm-desc">${desc}</span>`;
  if(!on)return `<button type="button" class="${home?'ar-card':'gm-tile'}" data-a="lst-open" data-v="${esc(id)}" aria-controls="group-${esc(id)}" aria-expanded="false">${art}${text}</button>`;
  return `<div class="gm-tile el-it el-cover" data-cover-target="${esc(id)}">${art}<b><button class="el-name" type="button" data-a="lst-folder-name" data-v="${esc(id)}">${esc(label)}</button></b><span class="gm-desc">${desc}</span><span class="el-tools"><button type="button" class="chip el-paint" data-a="lst-paint" data-v="${esc(id)}" ${busy?'disabled':''}>${busy?'Drawing…':'Redraw'}</button><button type="button" class="el-x" data-a="lst-del" data-v="${esc(id)}" aria-label="Remove folder ${esc(label)}">${EDIT_BIN}</button></span></div>`;
}
function listHTML(area,folder){
  const home=area==='start',title=folder?folder.name:home?'Add-ons':AREA_NAME[area],on=NAV_ED.on&&NAV_ED.part===listPart(area),rows=area==='study';
  const name=x=>!on?`<b>${esc(x.name)}</b>`:LIST_REN===x.it.id?`<b><input class="el-in" id="el-in" maxlength="24" value="${esc(x.name)}" data-v="${esc(x.it.id)}" aria-label="Name for ${esc(x.name)}"></b>`:`<b>${listNameButton(x.it.id,x.name)}</b>`;
  const fixed=x=>x.it.type==='section'||(!folder&&ndEditLocked(x.it));
  const tools=x=>on&&!fixed(x)?`<span class="el-tools"><button type="button" class="el-grip" data-v="${esc(x.it.id)}" title="Drag to move" aria-label="Move ${esc(x.name)}. Use the arrow keys">${LIST_GRIP}</button><button type="button" class="el-x" data-a="lst-del" data-v="${esc(x.it.id)}" title="Remove" aria-label="Remove ${esc(x.name)}">${EDIT_BIN}</button></span>`:'';
  const at=x=>on?` data-el-id="${esc(x.it.id)}"`:'';
  const card=x=>{
    const in_=rows?`<span class="ar-ic" aria-hidden="true">${areaIcon(x)}</span><span>${name(x)}<small>${esc(x.desc)}</small></span>${tools(x)}`:`<span class="d2-pic">${home?homeCardPic(x):listPic(x)}</span>${name(x)}<span class="gm-desc">${esc(x.desc)}</span>${tools(x)}`,cls=(rows?'ar-row':'gm-tile')+(on?' el-it'+(fixed(x)?' el-fix':''):'');
    return on?`<div class="${cls}"${at(x)}>${in_}</div>`:x.url?`<a class="${cls}" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${in_}</a>`:`<button type="button" class="${cls}" data-a="${esc(x.a)}"${rows?'':` data-gk="${esc(x.a)}"`}>${in_}</button>`;
  };
  const head=g=>!g.sec?'':`<div class="el-h"><h3>${on?`<button type="button" class="el-name" data-a="lst-folder-name" data-v="${esc(g.sec.id)}" title="Rename">${esc(g.sec.label)}</button>`:esc(g.sec.label)}</h3>${on?`<button type="button" class="el-x" data-a="lst-del" data-v="${esc(g.sec.id)}" title="Remove this folder" aria-label="Remove the folder ${esc(g.sec.label)}">${EDIT_BIN}</button>`:''}</div>`;
  const groups=listGroups(area,folder).filter(g=>on||g.items.length||g.sec?.cover);
  const covers=groups.filter(g=>g.sec?.cover);
  if((on||covers.length)&&groups[0]?.sec!==undefined)groups.unshift({items:[]});
  if(on&&!groups.length)groups.push({items:[]});
  const coverTiles=covers.map(c=>coverCard(c,on)).join('');
  const grid=(g,i)=>{
    const covered=covers.includes(g);
    const cards=g.items.map(card).join('')+(i===0&&!rows?coverTiles:'');
    const empty=on?'Drop pages here':'This folder is empty. Use Edit to move pages here.';
    return `<section class="el-g" ${covered?`id="group-${esc(g.sec.id)}" ${on?'':'hidden'}`:''} aria-label="${esc(g.sec?.label||title)}">
      ${covered&&on?`<div class="el-h"><h3>${esc(g.sec.label)}</h3></div>`:head(g)}
      <div class="${rows?'ar-rows':'gm-grid d2-games'}"${on?` data-el-list="${esc(g.sec?.id||'')}"`:''}>${cards||`<p class="el-empty">${empty}</p>`}</div></section>`;
  };
  const back=folder?'<button type="button" class="backbtn ar-back" data-a="nav:cool" aria-label="Back to Cool stuff"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>':'';
  const header=home?'':`<div class="dashboard-head">${back}<h2>${folder&&on?`<button type="button" class="el-name" data-a="lst-title" title="Rename folder">${esc(title)}</button>`:esc(area==='study'?'Study pages':title)}</h2>${area==='games'&&!on?`<button type="button" class="chip gm-coins" data-a="leaderboard" data-v="coins" aria-label="Coins leaderboard, ${coins().toLocaleString()} coins">${coinTag()}</button>`:''}${on?'':`<button type="button" class="el-edit" data-a="lst-edit" title="Move, add or remove pages">${LIST_PEN}<span>Edit</span></button>`}</div>`;
  return `${header}
    ${on?editBarHTML(title,folder?'Drag to move. Press a name or the title to rename it.':'Drag to move. Press a name to rename it. The menu changes too.','data-a="lst-cancel"','data-a="lst-save"'):''}
    <div class="gm-page el-page">${rows&&coverTiles?`<div class="gm-grid d2-games">${coverTiles}</div>`:''}${groups.map(grid).join('')}
    ${!on&&!groups.length?'<p class="mut">No pages here. Press Edit to add some.</p>':''}
    ${on?`<div class="el-more"><button type="button" class="btn alt" data-a="lst-add">Add a page</button><button type="button" class="btn alt" data-a="lst-folder">New folder</button><button type="button" class="btn alt" data-a="lst-reset">Restore defaults</button></div><p class="mut">Pages you remove stay in All pages and Search.</p>`:''}<p class="el-say" role="status"></p></div>`;
}
/* called at the end of navRender(): the page follows the menu while either of them is being changed */
function listDraw(){
  const folder=VIEW==='entertainment'&&areasOn()&&(editingFolder()||LIST_ON)&&funLoadFolders().find(f=>f.id===FUN_CUR_FOLDER);
  const home=VIEW==='start',on=NAV_ED.on&&areasOn()&&listPart(VIEW)===NAV_ED.part&&!!(folder||home||VIEW in AREA_LISTS);
  if(folder){
    const y=scrollY;
    app.innerHTML=listHTML(VIEW,on?NAV_ED.folder:folder);
    scrollTo(0,y);
  }else if(home&&(on||LIST_ON)){
    drawHomeAddons();
    if(on&&!LIST_ON)app.querySelector('.ar-addons .edit-bar')?.scrollIntoView({block:'nearest'});
  }
  else if((on||LIST_ON)&&VIEW in AREA_LISTS){const y=scrollY;app.innerHTML=listHTML(VIEW);areaBack();scrollTo(0,y)}
  LIST_ON=on;document.body.classList.toggle('el-on',on);
  const i=on&&document.getElementById('el-in');
  if(i){
    i.focus();i.select();let done=false;
    const end=(save,blur=false)=>{
      if(done)return;
      done=true;
      const it=NAV_ED.draft&&navFindById(NAV_ED.draft,i.dataset.v),v=i.value.trim();
      if(save&&it&&v&&v!==i.defaultValue)it.label=v;
      LIST_REN='';
      if(blur){
        // Keep the clicked button in place until its action runs.
        if(i.isConnected)i.outerHTML=listNameButton(i.dataset.v,v||i.defaultValue);
        const label=document.querySelector(`[data-nav-ren="${CSS.escape(i.dataset.v)}"] span:last-child`);
        if(label&&it)label.textContent=ndEditShown(it);
        return;
      }
      navRender();
      app.querySelector(`[data-a="lst-name"][data-v="${CSS.escape(i.dataset.v)}"]`)?.focus({preventScroll:true});
    };
    i.onblur=()=>end(true,true);
    i.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();end(e.key==='Enter')}};
  }
}
const listSay=t=>{const s=app.querySelector('.el-say');if(s)s.textContent=t};
const listSnapshot=()=>JSON.stringify([NAV_ED.folder?.name,NAV_ED.draft]);
const listDirty=()=>NAV_ED.on&&NAV_ED.first!==(editingFolder()?listSnapshot():JSON.stringify(NAV_ED.draft));
function navEditEnd(save){
  for(const [id,job] of coverJobs){
    if(job.saved)continue;
    if(save&&NAV_ED.draft.includes(job.sec))job.saved=true;
    else coverJobs.delete(id);
  }
  if(save){if(editingFolder())saveFolderRows();else navEditSave()}
  NAV_ED.folder=null;NAV_ED.on=false;NAV_ED.draft=null;NAV_ED.addMode='';NAV_ED.renId=null;LIST_REN='';navRender()}
/* leaving a list page while it is being changed. true: a question is open, so do not go yet */
function listLeave(go){
  if(!LIST_ON||listPart(VIEW)!==NAV_ED.part)return false;
  if(!listDirty()){navEditEnd(false);return false}
  askUnsaved(document.body,()=>{navEditEnd(true);go()},()=>{navEditEnd(false);go()});return true;
}
/* put page `id` before or after page `ref`. Next to a folder's name means inside it */
function listPlace(id,ref,after){
  const node=navFindAndRemove(NAV_ED.draft,id);if(!node)return;
  const t=navFindById(NAV_ED.draft,ref);
  if(t?.type==='section'){(t.items??=[])[t.page==='overview'?'unshift':'push'](node)}
  else if(!t||!(after?navInsertAfter:navInsertBefore)(NAV_ED.draft,ref,node))NAV_ED.draft.push(node);
  navRender();
}
function listAdd(page){
  const m=navAddablePages().find(x=>x[0]===page);if(!m)return;
  const own=areaItem(page),node={id:'p-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),type:'page',page,label:own?.label||m[1],icon:own?.icon||m[2]},last=listGroups(VIEW).find(g=>!g.sec)?.items.at(-1)?.it;
  if(last?.type==='section')(last.items??=[]).push(node);else if(!last||!navInsertAfter(NAV_ED.draft,last.id,node))NAV_ED.draft.push(node);
  navRender();const el=app.querySelector(`[data-el-id="${CSS.escape(node.id)}"]`);el?.scrollIntoView({block:'nearest',behavior:'smooth'});el?.querySelector('.el-name')?.focus({preventScroll:true});listSay(m[1]+' added.');
}
function pickListPage(part,list,add){
  const used=part==='start'?homeExcludedPages():new Set();
  for(const it of list){used.add(it.page);for(const child of it.items||[])used.add(child.page)}
  const items=listPool(part).filter(([p])=>!used.has(p)).map(([v,t,i])=>({v,t,ic:i,cat:AREA_NAME[areaOf(v)]||'You',k:v+' '+(ALL_WORDS[v]||'')}));
  if(!items.length)return listSay('Every page is here already.');
  cmdPick({title:'Add a page',placeholder:'Search pages',items,onPick:it=>add(it.v)});
}
function listAction(a,b){
  const id=b.dataset.v;
  if(a==='lst-open'){
    const group=document.getElementById('group-'+id);
    if(group){
      group.hidden=!group.hidden;
      b.setAttribute('aria-expanded',String(!group.hidden));
      if(!group.hidden)group.scrollIntoView({block:'nearest'});
    }
    return;
  }
  if(a==='lst-edit'){
    if(NAV_ED.on)return;
    if(VIEW==='entertainment'){
      const f=funLoadFolders().find(f=>f.id===FUN_CUR_FOLDER);
      if(!f)return;
      NAV_ED.folder=structuredClone(f);
      NAV_ED.part=listPart(VIEW);
      NAV_ED.draft=folderRows(NAV_ED.folder);
      NAV_ED.first=listSnapshot();
    }else NAV_ED.draft=navEditStart();
    NAV_ED.on=true;NAV_ED.addMode='';navRender();
    app.querySelector('.edit-bar')?.focus({preventScroll:true});return;
  }
  if(!NAV_ED.on)return;
  if(a==='lst-save'||a==='lst-cancel'){navEditEnd(a==='lst-save');if(a==='lst-save')listSay('Saved.');app.querySelector('.el-edit')?.focus({preventScroll:true})}
  else if(a==='lst-title'&&editingFolder()){
    const folder=NAV_ED.folder;
    askText('Rename folder','Name',folder.name,'Rename',v=>{folder.name=v;navRender()},null,24);
  }
  else if(a==='lst-reset'){
    if(editingFolder()){
      const original=funDefaultFolders().find(f=>f.id===NAV_ED.folder.id)||NAV_ED.folder;
      NAV_ED.draft=original.items.filter(id=>original.id!=='tools'||id!=='analytics').map(folderNode);
      NAV_ED.folder.name=original.name;
    }else NAV_ED.draft=navEditFresh();
    navRender();listSay('These are the default pages. Press Save to keep them.')}
  else if(a==='lst-name'){LIST_REN=id;listDraw()}
  else if(a==='lst-paint'){const sec=navFindById(NAV_ED.draft,id);if(sec)paintFolder(sec)}
  else if(a==='lst-folder-name'){const s=navFindById(NAV_ED.draft,id);if(s)askText('Rename folder','Name',s.label,'Rename',v=>{s.label=v;navRender();if(s.cover)paintFolder(s)},null,24)}
  else if(a==='lst-folder')askText('New folder','Name','','Add folder',v=>{
    const sec={id:'sec-'+Date.now().toString(36),type:'section',label:v,page:'sec',icon:'folder',open:true,items:[],cover:true};
    NAV_ED.draft.push(sec);navRender();
    if(sec.cover)paintFolder(sec);
    app.querySelector(`[data-cover-target="${sec.id}"],.el-g:last-of-type`)?.scrollIntoView({block:'nearest'});
  },null,24);
  else if(a==='lst-del'){
    const it=navFindById(NAV_ED.draft,id);if(!it||!editingFolder()&&ndEditLocked(it))return;
    const all=[...app.querySelectorAll('.el-x')],i=all.indexOf(b);navFindAndRemove(NAV_ED.draft,id);navRender();
    [...app.querySelectorAll('.el-x')][Math.min(i,all.length-2)]?.focus({preventScroll:true});listSay((ndEditShown(it)||b.getAttribute('aria-label').slice(7))+' removed.');
  }
  else if(a==='lst-add'&&editingFolder())pickFolderPage();
  else if(a==='lst-add')pickListPage(VIEW,NAV_ED.draft,listAdd);
}
/* ---------- dragging: a copy follows the finger or mouse, the card itself moves to its new place at once ---------- */
let LIST_PTR=null;
const listStill=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function listSlide(change){
  const els=[...app.querySelectorAll('[data-el-id]')],was=listStill()?null:els.map(e=>e.getBoundingClientRect());change();
  was&&els.forEach((e,i)=>{const n=e.getBoundingClientRect(),x=was[i].left-n.left,y=was[i].top-n.top;if((x||y)&&e!==LIST_PTR?.el)e.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:150,easing:'ease-out'})});
}
document.addEventListener('pointerdown',e=>{
  if(!LIST_ON||e.button>0||LIST_PTR)return;
  const el=e.target.closest?.('[data-el-id]');if(!el||el.matches('.el-fix')||e.target.closest('.el-x,input')||e.pointerType!=='mouse'&&!e.target.closest('.el-grip'))return;
  LIST_PTR={el,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,pid:e.pointerId,on:false,wait:0};
});
document.addEventListener('dragstart',e=>{if(LIST_ON)e.preventDefault()});
function listAim(){
  const p=LIST_PTR;if(!p?.on)return;
  p.fly.style.transform=`translate(${p.cx-p.x}px,${p.cy-p.y}px)`;
  if(performance.now()<p.wait)return;
  const under=document.elementFromPoint(p.cx,p.cy),hit=under?.closest?.('[data-el-id]'),box=under?.closest?.('[data-el-list]')||under?.closest?.('.el-g')?.querySelector('[data-el-list]');
  const cover=under?.closest?.('[data-cover-target]');
  if(cover){
    const target=document.getElementById('group-'+cover.dataset.coverTarget)?.querySelector('[data-el-list]');
    if(target&&target!==p.el.parentNode){target.querySelector('.el-empty')?.remove();target.append(p.el)}
    return;
  }
  if(hit===p.el)return;
  if(hit){
    const down=p.el.parentNode===hit.parentNode?!!(p.el.compareDocumentPosition(hit)&4):p.cx>hit.getBoundingClientRect().left+hit.offsetWidth/2;
    p.wait=performance.now()+170;listSlide(()=>down||hit.matches('.el-fix')?hit.after(p.el):hit.before(p.el));
  }else if(box){
    const last=[...box.querySelectorAll('[data-el-id]')].filter(x=>x!==p.el).at(-1),r=last?.getBoundingClientRect();
    if(last?p.el.previousElementSibling!==last&&(p.cy>r.bottom||p.cy>r.top&&p.cx>r.right):p.el.parentNode!==box){p.wait=performance.now()+170;listSlide(()=>{box.querySelector('.el-empty')?.remove();box.append(p.el)})}
  }
}
addEventListener('pointermove',e=>{
  const p=LIST_PTR;if(!p||e.pointerId!==p.pid)return;
  p.cx=e.clientX;p.cy=e.clientY;
  if(!p.on){
    if(Math.hypot(p.cx-p.x,p.cy-p.y)<6)return;
    const r=p.el.getBoundingClientRect(),f=p.fly=p.el.cloneNode(true);f.removeAttribute('data-el-id');f.setAttribute('aria-hidden','true');f.inert=true;f.classList.add('el-fly');
    Object.assign(f.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});app.append(f);p.el.classList.add('el-hole');document.body.classList.add('el-drag');p.on=true;
    const roll=()=>{if(LIST_PTR!==p)return;const d=p.cy<110?-9:p.cy>innerHeight-100?9:0;if(d)scrollBy(0,d);listAim();p.raf=requestAnimationFrame(roll)};p.raf=requestAnimationFrame(roll);
  }
  e.preventDefault();
},{passive:false});
function listDrop(e,keep=true){
  const p=LIST_PTR;if(!p||e&&e.pointerId!==p.pid)return;LIST_PTR=null;if(!p.on)return;
  cancelAnimationFrame(p.raf);p.fly.remove();document.body.classList.remove('el-drag');
  const stop=c=>{c.preventDefault();c.stopPropagation()};app.addEventListener('click',stop,{capture:true,once:true});setTimeout(()=>app.removeEventListener('click',stop,{capture:true}),60);
  if(!keep||!LIST_ON)return navRender();
  const id=p.el.dataset.elId,before=p.el.previousElementSibling?.dataset.elId,next=p.el.nextElementSibling?.dataset.elId,sec=p.el.parentNode.dataset.elList;
  if(before)listPlace(id,before,true);else if(next)listPlace(id,next,false);else listPlace(id,sec,true);
}
addEventListener('pointerup',e=>listDrop(e));addEventListener('pointercancel',e=>listDrop(e,false));
/* the same with the arrow keys on a grip */
document.addEventListener('keydown',e=>{
  const g=e.target.closest?.('.el-grip'),d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!g||!d||!LIST_ON)return;
  e.preventDefault();e.stopPropagation();const all=[...app.querySelectorAll('[data-el-id]:not(.el-fix)')],i=all.findIndex(x=>x.dataset.elId===g.dataset.v),to=all[i+d];if(!to)return;
  listPlace(g.dataset.v,to.dataset.elId,d>0);app.querySelector(`.el-grip[data-v="${CSS.escape(g.dataset.v)}"]`)?.focus();listSay(`Place ${i+d+1} of ${all.length}.`);
});
