async function obsidianSaveNote(state){
  const folderIn=document.getElementById('obs-ed-folder')?.value||'';
  const customIn=document.getElementById('obs-ed-custom')?.value||'';
  const nameIn=document.getElementById('obs-ed-name')?.value||'';
  const textIn=document.getElementById('obs-ed-text')?.value??state.editor?.text??'';
  const useDir=folderIn==='__custom__'?customIn:folderIn;
  const relPath=state.editor?.origPath&&!state.editor.isNew?state.editor.origPath:obsCleanPath(useDir,nameIn);
  if(!relPath){state.message='Enter a file name first.';obsidianDraw(state);return}
  state.busy=true;obsidianDraw(state);
  let wroteDisk=false,modified=Date.now(),size=new Blob([textIn]).size;
  try{
    if(state.folder?.handle){
      try{
        const res=await obsidianWriteLocalFile(state.folder.handle,relPath,textIn);
        if(res){wroteDisk=true;modified=res.modified;size=res.size}
      }catch(e){wroteDisk=false}
    }
    const pending=!wroteDisk;
    const prevNotes=new Map((state.folder?.notes||[]).map(n=>[n.path,n]));
    prevNotes.set(relPath,{path:relPath,modified,size,pending});
    const folder={owner:state.owner,handle:state.folder?.handle||null,name:state.folder?.name||'Obsidian Vault',notes:[...prevNotes.values()].sort((a,b)=>a.path.localeCompare(b.path)),revision:crypto.randomUUID(),updatedAt:Date.now()};
    const noteRec={owner:state.owner,path:relPath,text:textIn,modified,pending};
    await obsidianSave(state,folder,[noteRec],[]);
    state.folder=folder;
    state.note=noteRec;
    state.editor=null;
    if(obsCloudReady())await obsidianCloudPush(state,[noteRec],[]);
    const msg=wroteDisk
      ?`Saved "${relPath}" directly to Obsidian${obsCloudReady()?' & cloud':''}.`
      :obsCloudReady()
        ?`Saved "${relPath}" to cloud — will write into Obsidian next time your laptop syncs.`
        :`Saved "${relPath}" in this browser.`;
    state.message=msg;
  }catch(e){
    state.message='Could not save note. Please try again.';
  }finally{
    state.busy=false;
    obsidianDraw(state);
  }
}
async function obsidianQuickSave(state,relPath,nextText){
  if(!state||!relPath)return;
  if(typeof state.onQuickSave==='function')return state.onQuickSave(relPath,nextText);
  let wroteDisk=false,modified=Date.now(),size=new Blob([nextText]).size;
  try{
    if(state.folder?.handle){
      try{
        const res=await obsidianWriteLocalFile(state.folder.handle,relPath,nextText);
        if(res){wroteDisk=true;modified=res.modified;size=res.size}
      }catch{wroteDisk=false}
    }
    const pending=!wroteDisk;
    const prevNotes=new Map((state.folder?.notes||[]).map(n=>[n.path,n]));
    prevNotes.set(relPath,{path:relPath,modified,size,pending});
    const folder={owner:state.owner,handle:state.folder?.handle||null,name:state.folder?.name||'Obsidian Vault',notes:[...prevNotes.values()].sort((a,b)=>a.path.localeCompare(b.path)),revision:crypto.randomUUID(),updatedAt:Date.now()};
    const noteRec={owner:state.owner,path:relPath,text:nextText,modified,pending};
    await obsidianSave(state,folder,[noteRec],[]);
    state.folder=folder;
    if(state.note?.path===relPath)state.note=noteRec;
    if(obsCloudReady())await obsidianCloudPush(state,[noteRec],[]);
  }catch{}
}
const OBS_DIRS_KEY='amlq-obs-dirs';
const obsOpenDirs=()=>{const a=ls.get(OBS_DIRS_KEY,[]);return new Set(Array.isArray(a)?a:[])};
const obsSaveDirs=set=>ls.set(OBS_DIRS_KEY,[...set].slice(0,300));
function obsidianRows(state){
  const list=document.getElementById('obs-list');
  if(!list||!state.folder)return;
  const query=state.query.trim().toLowerCase();
  const notes=state.folder.notes.filter(note=>note.path.toLowerCase().includes(query));
  if(!notes.length){
    list.className='obs-ftree';
    list.innerHTML=`<p class="mut" style="margin:8px 2px">${query?'No matching notes.':'No Markdown notes yet. Tap ＋ to create one.'}</p>`;
    return;
  }
  const root={dirs:new Map(),files:[],count:0};
  for(const note of notes){
    const parts=note.path.split('/').filter(Boolean);
    const fileName=parts.pop();
    let cur=root;cur.count++;
    let acc='';
    for(const seg of parts){
      acc=acc?acc+'/'+seg:seg;
      if(!cur.dirs.has(seg))cur.dirs.set(seg,{name:seg,path:acc,dirs:new Map(),files:[],count:0});
      cur=cur.dirs.get(seg);cur.count++;
    }
    cur.files.push({note,name:fileName.replace(/\.md$/i,'')});
  }
  const openSet=obsOpenDirs();
  const renderNode=node=>{
    const dirs=[...node.dirs.values()].sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base',numeric:true}));
    const files=[...node.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base',numeric:true}));
    let html='';
    for(const d of dirs){
      const isOpen=!!query||openSet.has(d.path);
      html+=`<div class="obs-fgrp${isOpen?' open':''}" data-obs-dwrap="${esc(d.path)}">
        <button type="button" class="obs-fdir" data-obs-dir="${esc(d.path)}" aria-expanded="${isOpen}">
          <span class="obs-fdir-ch" aria-hidden="true">▸</span>
          ${ic('folder')}
          <span class="obs-fdir-lbl">${esc(d.name)}</span>
          <span class="obs-fdir-cnt">${d.count}</span>
        </button>
        <div class="obs-fsub">${renderNode(d)}</div>
      </div>`;
    }
    for(const f of files){
      html+=`<button type="button" class="obs-ffile" data-a="obs-note" data-v="${esc(f.note.path)}"${state.note?.path===f.note.path?' aria-current="true"':''}>
        ${ic('file')}
        <span class="obs-ffile-lbl">${esc(f.name)}</span>
        ${f.note.pending?'<span class="obs-pend" title="Waiting for laptop sync to write into Obsidian">Pending</span>':''}
      </button>`;
    }
    return html;
  };
  list.className='obs-ftree';
  list.innerHTML=renderNode(root);
  list.onclick=ev=>{
    const dirBtn=ev.target.closest('[data-obs-dir]');
    if(!dirBtn)return;
    const dp=dirBtn.dataset.obsDir;
    const grp=dirBtn.closest('.obs-fgrp');
    const nowOpen=grp.classList.toggle('open');
    dirBtn.setAttribute('aria-expanded',String(nowOpen));
    const s=obsOpenDirs();
    if(nowOpen)s.add(dp);else s.delete(dp);
    obsSaveDirs(s);
  };
}
function obsMdInline(raw){
  const codeSlots=[];
  let s=String(raw||'').replace(/`([^`\n]+)`/g,(_,c)=>{codeSlots.push('<code>'+esc(c)+'</code>');return '\x00C'+(codeSlots.length-1)+'\x00'});
  /* formulas: a price such as $5 or $10 is not one */
  s=s.replace(/\$\$([^$\n]+)\$\$|(^|[^\\$\w])\$(?=[^\s$])((?:\\.|[^$\\\n])*[^\s\\$]|[^\s$])\$(?![\d$])/g,(_,b,pre,t)=>{codeSlots.push(texHTML(b||t,!!b));return (pre||'')+'\x00C'+(codeSlots.length-1)+'\x00'});
  s=esc(s);
  /* Obsidian embedded image ![[image.png|400]] */
  s=s.replace(/!\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g,(_,tgt,opt)=>{
    const clean=tgt.trim();
    if(OBS_IMG_EXT.test(clean)){
      const wMatch=/^(\d+)(?:x\d+)?$/.exec((opt||'').trim());
      const style=wMatch?` style="max-width:min(100%,${Math.max(60,Math.min(1200,+wMatch[1]))}px)"`:'';
      const alt=wMatch?clean:(opt||clean).trim();
      return `<span class="obs-img-box"><img class="obs-img" data-obs-img="${clean}" alt="${alt}"${style} loading="lazy" title="Click to zoom"></span>`;
    }
    return `<button type="button" class="obs-wiki" data-obs-wiki="${clean}">${(opt||clean).trim()}</button>`;
  });
  /* Standard Markdown image ![alt](src) */
  s=s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,(_,alt,src)=>{
    if(/^https?:\/\//i.test(src)){
      const safe=safeMediaUrl(src);
      if(!safe)return alt;
      codeSlots.push(`<span class="obs-img-box"><img class="obs-img" src="${safe}" alt="${alt}" loading="lazy" title="Click to zoom"></span>`);
      return '\x00C'+(codeSlots.length-1)+'\x00';
    }
    let dec=src;try{dec=decodeURIComponent(src)}catch{}
    codeSlots.push(`<span class="obs-img-box"><img class="obs-img" data-obs-img="${esc(dec)}" alt="${alt}" loading="lazy" title="Click to zoom"></span>`);
    return '\x00C'+(codeSlots.length-1)+'\x00';
  });
  /* Obsidian [[WikiLink|Alias]] or [[WikiLink]] */
  s=s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(_,tgt,lbl)=>`<button type="button" class="obs-wiki" data-obs-wiki="${tgt.trim()}">${(lbl||tgt).trim()}</button>`);
  /* Markdown [label](url) */
  s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(_,lbl,url)=>{
    codeSlots.push(`<a class="obs-link" href="${url}" target="_blank" rel="noopener noreferrer">${lbl}<span class="obs-ext-ico" aria-hidden="true">↗</span></a>`);
    return '\x00C'+(codeSlots.length-1)+'\x00';
  });
  /* Bare URLs (e.g. https://notebooklm.google.com/) */
  s=s.replace(/\b(https?:\/\/[^\s<>"')]+)/g,url=>{
    const clean=url.replace(/[.,;:!?]+$/,'');
    const tail=url.slice(clean.length);
    codeSlots.push(`<a class="obs-link" href="${clean}" target="_blank" rel="noopener noreferrer">${clean}<span class="obs-ext-ico" aria-hidden="true">↗</span></a>`);
    return '\x00C'+(codeSlots.length-1)+'\x00'+tail;
  });
  s=s.replace(/==([^=\n]+)==/g,'<mark class="obs-hl">$1</mark>');
  s=s.replace(/~~([^~\n]+)~~/g,'<del>$1</del>');
  s=s.replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>');
  s=s.replace(/\*([^*\n]+)\*/g,'<em>$1</em>');
  s=s.replace(/\x00C(\d+)\x00/g,(_,i)=>codeSlots[+i]||'');
  return s;
}
function obsMd(raw){
  const src=String(raw||'').replace(/\r\n?/g,'\n');
  const lines=src.split('\n');
  const out=[];
  let i=0;
  const isListLine=l=>/^([ \t]*)(?:(\d+)\.|([-*+]))[ \t]+(.*)$/.exec(l);
  const indentOf=s=>{let n=0;for(const ch of s)n+=ch==='\t'?4:1;return n};
  const parseListBlock=()=>{
    const items=[];
    while(i<lines.length){
      const m=isListLine(lines[i]);if(!m)break;
      const ind=indentOf(m[1]),num=m[2]||'',rest=m[4];
      const cb=/^\[([ xX])\]\s*(.*)$/.exec(rest);
      const checked=cb?cb[1].toLowerCase()==='x':null;
      const text=cb?cb[2]:rest;
      items.push({ind,num,checked,text,lineIdx:i,children:[]});
      i++;
    }
    const root={ind:-1,children:[]},stack=[root];
    for(const it of items){
      while(stack.length>1&&stack[stack.length-1].ind>=it.ind)stack.pop();
      stack[stack.length-1].children.push(it);
      stack.push(it);
    }
    const renderNodes=(nodes,isRoot)=>{
      if(!nodes.length)return '';
      return `<ul class="obs-tree${isRoot?' obs-tree-root':''}">${nodes.map(n=>{
        const hasKids=n.children.length>0;
        const fold=hasKids?'<button type="button" class="obs-fold" data-obs-fold aria-label="Toggle section">▾</button>':'';
        const mk=n.num?`<span class="obs-mk">${esc(n.num)}.</span>`:(n.checked===null?'<span class="obs-mk">•</span>':'');
        const cb=n.checked!==null?`<span class="obs-cb${n.checked?' on':''}" data-obs-cb-line="${n.lineIdx}" role="checkbox" aria-checked="${n.checked}" tabindex="0" title="Toggle done">${n.checked?'✓':''}</span>`:'';
        return `<li class="obs-li${hasKids?' folded':''}"><div class="obs-li-row">${fold}${mk}${cb}<span class="obs-li-tx${n.checked?' done':''}" data-obs-edit-line="${n.lineIdx}" data-obs-edit-kind="list" title="Click to edit">${obsMdInline(n.text)}<span class="obs-dots">…</span></span></div>${renderNodes(n.children,false)}</li>`;
      }).join('')}</ul>`;
    };
    return renderNodes(root.children,true);
  };
  const isTableSep=l=>/^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(l);
  const splitRow=l=>l.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim());
  const blocks=[];
  /* The lines between --- at the very top are the note's details (tags, dates). They fold into one line; change them in the editor. */
  if(/^---\s*$/.test(lines[0]||'')){
    const end=lines.findIndex((l,k)=>k>0&&/^(?:---|\.\.\.)\s*$/.test(l)),head=end>0?lines.slice(1,end):[],rows=[];
    if(end>0&&end<200&&head.every(l=>!l.trim()||/^\s*#/.test(l)||/^[^\s:][^:]*:(?:\s|$)/.test(l)||/^\s+\S|^- /.test(l))){
      for(const l of head){
        const m=/^([^\s:#][^:]*):\s*(.*)$/.exec(l);
        if(m)rows.push([m[1],m[2].replace(/^\[(.*)\]$/,'$1').replace(/^(["'])(.*)\1$/,'$2')]);
        else if(l.trim()&&!/^\s*#/.test(l)&&rows.length){const r=rows[rows.length-1];r[1]+=(r[1]?', ':'')+l.trim().replace(/^-\s+/,'')}
      }
      if(rows.length)blocks.push({type:'html',html:`<details class="obs-props"><summary>Note details</summary><dl>${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${v?obsMdInline(v):'-'}</dd>`).join('')}</dl></details>`});
      i=end+1;
    }
  }
  while(i<lines.length){
    const l=lines[i];
    if(!l.trim()){i++;continue}
    const cf=/^```(.*)$/.exec(l.trim());
    if(cf){
      i++;const buf=[];
      while(i<lines.length&&!/^```/.test(lines[i].trim())){buf.push(lines[i]);i++}
      if(i<lines.length)i++;
      blocks.push({type:'html',html:`<div class="obs-code"><pre><code>${esc(buf.join('\n'))}</code></pre><button type="button" class="obs-copy" data-obs-copy title="Copy code" aria-label="Copy code">${ic('copy')}</button></div>`});
      continue;
    }
    if(/^\$\$/.test(l.trim())){
      /* $$ … $$ over one or more lines. No closing $$: show the lines as they are */
      const one=/^\$\$(.+)\$\$$/.exec(l.trim());let end=i;if(!one){end=i+1;while(end<lines.length&&!/\$\$\s*$/.test(lines[end])&&lines[end].trim())end++}
      if(one||end<lines.length&&lines[end].trim()){
        const tex=one?one[1]:[l.trim().slice(2),...lines.slice(i+1,end),lines[end].replace(/\$\$\s*$/,'')].join('\n');
        blocks.push({type:'html',html:`<div class="obs-mathbox">${texHTML(tex,true)}</div>`});i=end+1;continue;
      }
    }
    const hm=/^(#{1,6})\s+(.*)$/.exec(l.trim());
    if(hm){blocks.push({type:'head',lv:hm[1].length,lineIdx:i,text:hm[2]});i++;continue}
    if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(l)){blocks.push({type:'html',html:'<hr>'});i++;continue}
    if(l.includes('|')&&i+1<lines.length&&isTableSep(lines[i+1])){
      const hdrIdx=i,hdr=splitRow(l);i+=2;
      const rows=[];
      while(i<lines.length&&lines[i].includes('|')&&lines[i].trim()){rows.push({idx:i,cells:splitRow(lines[i])});i++}
      const endIdx=rows.length?rows[rows.length-1].idx:hdrIdx+1;
      blocks.push({type:'html',html:`<div class="obs-tbl-block"><div class="obs-tbl-wrap"><table><thead><tr>${hdr.map((c,ci)=>`<th data-obs-cell-line="${hdrIdx}" data-obs-cell-col="${ci}" title="Click to edit cell">${obsMdInline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${hdr.map((_,ci)=>`<td data-obs-cell-line="${r.idx}" data-obs-cell-col="${ci}" title="Click to edit cell">${obsMdInline(r.cells[ci]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="obs-tbl-acts"><button type="button" class="chip" data-obs-tbl-add="row" data-obs-tbl-start="${hdrIdx}" data-obs-tbl-end="${endIdx}" data-obs-tbl-cols="${hdr.length}">＋ Row</button><button type="button" class="chip" data-obs-tbl-add="col" data-obs-tbl-start="${hdrIdx}" data-obs-tbl-end="${endIdx}" data-obs-tbl-cols="${hdr.length}">＋ Column</button></div></div>`});
      continue;
    }
    if(/^\s*>\s?/.test(l)){
      const ql=[];
      while(i<lines.length&&/^\s*>\s?/.test(lines[i])){ql.push({idx:i,txt:lines[i].replace(/^\s*>\s?/,'')});i++}
      const cm=/^\[!([A-Za-z]+)\]\s*(.*)$/.exec(ql[0]?.txt||'');
      if(cm){
        const kind=cm[1].toLowerCase();
        const cls=/warn|caution|danger|bug/.test(kind)?' warn':/tip|success|check/.test(kind)?' tip':'';
        const title=cm[2]||cm[1];
        blocks.push({type:'html',html:`<div class="obs-bq${cls}"><span class="obs-bq-t">${esc(title)}</span>${ql.slice(1).map(x=>`<p><span class="obs-pl" data-obs-edit-line="${x.idx}" data-obs-edit-kind="quote" title="Click to edit">${obsMdInline(x.txt)}</span></p>`).join('')}</div>`});
      }else{
        blocks.push({type:'html',html:`<div class="obs-bq">${ql.map(x=>`<p><span class="obs-pl" data-obs-edit-line="${x.idx}" data-obs-edit-kind="quote" title="Click to edit">${obsMdInline(x.txt)}</span></p>`).join('')}</div>`});
      }
      continue;
    }
    if(isListLine(l)){blocks.push({type:'html',html:parseListBlock()});continue}
    const pl=[];
    while(i<lines.length&&lines[i].trim()&&!/^```/.test(lines[i].trim())&&(!pl.length||!/^\$\$/.test(lines[i].trim()))&&!/^#{1,6}\s+/.test(lines[i].trim())&&!/^\s*>\s?/.test(lines[i])&&!isListLine(lines[i])&&!(lines[i].includes('|')&&i+1<lines.length&&isTableSep(lines[i+1]))){
      pl.push({idx:i,txt:lines[i]});i++;
    }
    blocks.push({type:'html',html:`<p>${pl.map(x=>`<span class="obs-pl" data-obs-edit-line="${x.idx}" data-obs-edit-kind="text" title="Click to edit">${obsMdInline(x.txt)}</span>`).join('<br>')}</p>`});
  }
  /* Build Obsidian-style nested collapsible heading sections */
  const headCount=blocks.filter(b=>b.type==='head').length;
  const rootSec={lv:0,children:[]},secStack=[rootSec];
  for(const b of blocks){
    if(b.type==='head'){
      while(secStack.length>1&&secStack[secStack.length-1].lv>=b.lv)secStack.pop();
      const node={type:'sec',lv:b.lv,lineIdx:b.lineIdx,text:b.text,children:[]};
      secStack[secStack.length-1].children.push(node);
      secStack.push(node);
    }else{
      secStack[secStack.length-1].children.push(b);
    }
  }
  const renderSec=nodes=>nodes.map(n=>{
    if(n.type==='html')return n.html;
    const hasBody=n.children.length>0;
    const fold=hasBody?'<button type="button" class="obs-fold" data-obs-hfold aria-label="Toggle section">▾</button>':'';
    const folded=hasBody&&headCount>=2&&n.lv>=2?' folded':'';
    return `<section class="obs-sec${folded}"><div class="obs-sec-head">${fold}<h${n.lv} data-obs-edit-line="${n.lineIdx}" data-obs-edit-kind="head" title="Click to edit">${obsMdInline(n.text)}${hasBody?'<span class="obs-dots">…</span>':''}</h${n.lv}></div>${hasBody?`<div class="obs-sec-body">${renderSec(n.children)}</div>`:''}</section>`;
  }).join('');
  return renderSec(rootSec.children);
}
function obsParseVisualLines(text){
  return String(text||'').replace(/\r\n?/g,'\n').split('\n').map(raw=>{
    const lm=/^([ \t]*)(?:(\d+)\.|([-*+]))[ \t]+(.*)$/.exec(raw);
    if(lm){
      let ind=0;for(const ch of lm[1])ind+=ch==='\t'?1:0.25;
      const depth=Math.min(6,Math.round(ind));
      const num=lm[2]||'',bul=lm[3]||'';
      const cbm=/^\[([ xX])\]\s*(.*)$/.exec(lm[4]);
      if(cbm)return {kind:'task',depth,indentRaw:lm[1],prefix:num?num+'.':'-',done:cbm[1].toLowerCase()==='x',text:cbm[2],raw,dirty:false};
      return {kind:'list',depth,indentRaw:lm[1],prefix:num?num+'.':(bul||'-'),done:false,text:lm[4],raw,dirty:false};
    }
    const hm=/^(#{1,6})\s+(.*)$/.exec(raw);
    if(hm)return {kind:'head',depth:0,indentRaw:'',prefix:hm[1],boldWrap:/^\*\*.*\*\*$/.test(hm[2]),done:false,text:hm[2].replace(/^\*\*(.*)\*\*$/,'$1'),raw,dirty:false};
    return {kind:'text',depth:0,indentRaw:'',prefix:'',done:false,text:raw,raw,dirty:false};
  });
}
function obsSerializeVisualLines(rows){
  return rows.map(r=>{
    if(!r.dirty&&typeof r.raw==='string')return r.raw;
    const pad=r.indentDirty?'\t'.repeat(Math.max(0,r.depth||0)):(typeof r.indentRaw==='string'?r.indentRaw:'\t'.repeat(Math.max(0,r.depth||0)));
    if(r.kind==='task')return `${pad}${r.prefix||'-'} [${r.done?'x':' '}] ${r.text}`;
    if(r.kind==='list')return `${pad}${r.prefix||'-'} ${r.text}`;
    if(r.kind==='head')return `${r.prefix||'##'} ${r.boldWrap?`**${r.text}**`:r.text}`;
    return r.text;
  }).join('\n');
}
function obsVisualEditorHTML(text){
  const rows=obsParseVisualLines(text);
  return `<div class="obs-ved" id="obs-ved">${rows.map((r,i)=>`<div class="obs-vrow${r.kind==='head'?' is-h':''}${r.kind==='task'&&r.done?' is-done':''}" data-vi="${i}" style="padding-left:${6+(r.depth||0)*18}px">
    ${r.kind==='task'?`<input type="checkbox" class="ov-done-cb" data-vcb="${i}"${r.done?' checked':''} aria-label="Done">`:r.kind==='head'?`<span class="nt-tag" style="font-size:10px">${esc(r.prefix)}</span>`:r.kind==='list'?`<span class="mut" style="font-size:12px;min-width:14px">${esc(r.prefix)}</span>`:''}
    <input type="text" data-vin="${i}" value="${esc(r.text)}" placeholder="${r.kind==='head'?'Heading…':r.kind==='task'?'Task…':'Write here…'}">
    <div class="obs-vacts">
      <button type="button" class="obs-vbtn" data-va="out" data-vi="${i}" title="Outdent">←</button>
      <button type="button" class="obs-vbtn" data-va="ind" data-vi="${i}" title="Indent">→</button>
      <button type="button" class="obs-vbtn" data-va="task" data-vi="${i}" title="Toggle checkbox">☑</button>
      <button type="button" class="obs-vbtn" data-va="del" data-vi="${i}" title="Delete line">✕</button>
    </div>
  </div>`).join('')}</div>
  <div class="obs-vbar">
    <button type="button" class="chip nt-pre" data-va="add-task">＋ Add task</button>
    <button type="button" class="chip nt-pre" data-va="add-head">＋ Add heading</button>
    <button type="button" class="chip nt-pre" data-va="add-text">＋ Add line</button>
  </div>`;
}
function obsBindVisualEditor(root,state){
  if(!root||!state?.editor)return;
  const rows=obsParseVisualLines(state.editor.text||'');
  const sync=()=>{state.editor.text=obsSerializeVisualLines(rows);const sb=root.closest('.obs-ed-grid')?.querySelector('.obs-q-sub');if(sb){const bytes=new Blob([state.editor.text]).size;sb.textContent=`${obsFmtBytes(bytes)} / 250 KB (${bytes>OBS_NOTE_MAX_BYTES?'local-only, over cloud limit':obsFmtBytes(Math.max(0,OBS_NOTE_MAX_BYTES-bytes))+' left'})`}};
  root.addEventListener('input',ev=>{
    const inp=ev.target.closest('[data-vin]');if(!inp)return;
    const i=+inp.dataset.vin;if(rows[i]){rows[i].text=inp.value;rows[i].dirty=true;sync()}
  });
  root.addEventListener('change',ev=>{
    const cb=ev.target.closest('[data-vcb]');if(!cb)return;
    const i=+cb.dataset.vcb;if(rows[i]){rows[i].done=cb.checked;rows[i].dirty=true;cb.closest('.obs-vrow')?.classList.toggle('is-done',cb.checked);sync()}
  });
  root.parentElement?.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-va]');if(!b)return;
    const act=b.dataset.va,i=b.dataset.vi!==undefined?+b.dataset.vi:-1;
    if(act==='out'&&rows[i]){rows[i].depth=Math.max(0,(rows[i].depth||0)-1);rows[i].dirty=true;rows[i].indentDirty=true;sync();obsidianDraw(state);return}
    if(act==='ind'&&rows[i]){rows[i].depth=Math.min(6,(rows[i].depth||0)+1);if(rows[i].kind==='text'){rows[i].kind='list';rows[i].prefix='-'}rows[i].dirty=true;rows[i].indentDirty=true;sync();obsidianDraw(state);return}
    if(act==='task'&&rows[i]){rows[i].kind=rows[i].kind==='task'?'text':'task';if(rows[i].kind==='task'&&!rows[i].prefix)rows[i].prefix='-';rows[i].dirty=true;sync();obsidianDraw(state);return}
    if(act==='del'&&rows[i]){rows.splice(i,1);sync();obsidianDraw(state);return}
    if(act==='add-task'){rows.push({kind:'task',depth:0,prefix:'-',done:false,text:'',dirty:true});sync();obsidianDraw(state);setTimeout(()=>document.querySelector(`[data-vin="${rows.length-1}"]`)?.focus(),20);return}
    if(act==='add-head'){rows.push({kind:'head',depth:0,prefix:'##',done:false,text:'',dirty:true});sync();obsidianDraw(state);setTimeout(()=>document.querySelector(`[data-vin="${rows.length-1}"]`)?.focus(),20);return}
    if(act==='add-text'){rows.push({kind:'text',depth:0,prefix:'',done:false,text:'',dirty:true});sync();obsidianDraw(state);setTimeout(()=>document.querySelector(`[data-vin="${rows.length-1}"]`)?.focus(),20);return}
  });
}
function obsBindMdInteractions(root,state){
  if(!root)return;
  root.addEventListener('click',async ev=>{
    const cb=ev.target.closest('[data-obs-cb-line]');
    if(cb&&state?.note&&!state.editor){
      ev.preventDefault();ev.stopPropagation();
      const idx=+cb.dataset.obsCbLine;
      const raw=String(state.note.text||'');
      const eol=raw.includes('\r\n')?'\r\n':'\n';
      const lines=raw.replace(/\r\n?/g,'\n').split('\n');
      if(lines[idx]!==undefined){
        const wasDone=/\[[xX]\]/.test(lines[idx]);
        lines[idx]=wasDone?lines[idx].replace(/\[[xX]\]/,'[ ]'):lines[idx].replace(/\[ \]/,'[x]');
        const nextText=lines.join(eol);
        state.note.text=nextText;
        cb.classList.toggle('on',!wasDone);
        cb.textContent=wasDone?'':'✓';
        cb.setAttribute('aria-checked',String(!wasDone));
        cb.closest('.obs-li-row')?.querySelector('.obs-li-tx')?.classList.toggle('done',!wasDone);
        obsidianQuickSave(state,state.note.path,nextText);
        return;
      }
    }
    const cpb=ev.target.closest('[data-obs-copy]');
    if(cpb){ev.preventDefault();ev.stopPropagation();const t=cpb.parentElement.querySelector('code')?.textContent||'';navigator.clipboard?.writeText(t).then(()=>{cpb.innerHTML=ic('check');setTimeout(()=>{cpb.innerHTML=ic('copy')},1400)},()=>{});return}
    const hf=ev.target.closest('[data-obs-hfold]');
    if(hf){ev.preventDefault();ev.stopPropagation();hf.closest('.obs-sec')?.classList.toggle('folded');return}
    const f=ev.target.closest('[data-obs-fold],.obs-dots');
    if(f){
      ev.preventDefault();ev.stopPropagation();
      const secHead=f.closest('.obs-sec-head');
      if(secHead){secHead.closest('.obs-sec')?.classList.toggle('folded');return}
      f.closest('.obs-li')?.classList.toggle('folded');return;
    }
    const zImg=ev.target.closest('img.obs-img');
    if(zImg&&zImg.src){
      ev.preventDefault();ev.stopPropagation();
      const lb=document.createElement('div');
      lb.className='obs-img-lb';
      lb.innerHTML=`<img src="${esc(zImg.src)}" alt="${esc(zImg.alt||'')}">`;
      lb.addEventListener('click',()=>lb.remove());
      document.body.append(lb);
      if(mobileNav.matches){try{history.pushState({lilGuard:2,act:1,v:'obs-lb'},'')}catch{}}
      return;
    }
    const w=ev.target.closest('[data-obs-wiki]');
    if(w&&state?.folder?.notes){
      const q=w.dataset.obsWiki.toLowerCase().replace(/\.md$/,'');
      const hit=state.folder.notes.find(n=>{
        const p=n.path.toLowerCase().replace(/\.md$/,'');
        return p===q||p.endsWith('/'+q);
      });
      if(hit)obsidianAction('obs-note',hit.path);
      else fileResult('Obsidian',`Note “${w.dataset.obsWiki}” not found in linked vault.`);
      return;
    }
    /* Table +Row / +Column buttons */
    const tblBtn=ev.target.closest('[data-obs-tbl-add]');
    if(tblBtn&&state?.note&&!state.editor){
      ev.preventDefault();ev.stopPropagation();
      const mode=tblBtn.dataset.obsTblAdd;
      const start=+tblBtn.dataset.obsTblStart,end=+tblBtn.dataset.obsTblEnd,cols=Math.max(1,+tblBtn.dataset.obsTblCols||1);
      const raw=String(state.note.text||'');
      const eol=raw.includes('\r\n')?'\r\n':'\n';
      const lines=raw.replace(/\r\n?/g,'\n').split('\n');
      if(mode==='row'){
        lines.splice(end+1,0,'| '+Array(cols).fill('').join(' | ')+' |');
      }else if(mode==='col'){
        for(let li=start;li<=end&&li<lines.length;li++){
          const trimmed=lines[li].trim();
          const hasEnd=trimmed.endsWith('|');
          const add=li===start+1?' --- |':(li===start?' New |':'  |');
          lines[li]=hasEnd?lines[li].replace(/\|\s*$/,'|'+add):lines[li]+' |'+add;
        }
      }
      const nextText=lines.join(eol);
      state.note.text=nextText;
      const openSecs=new Set([...root.querySelectorAll('.obs-sec:not(.folded) [data-obs-edit-line]')].map(e=>e.textContent.trim()));
      root.innerHTML=obsMd(nextText);
      root.querySelectorAll('.obs-sec').forEach(sec=>{
        const h=sec.querySelector(':scope>.obs-sec-head [data-obs-edit-line]');
        if(h&&openSecs.has(h.textContent.trim()))sec.classList.remove('folded');
      });
      obsHydrateImages(root,state);
      obsidianQuickSave(state,state.note.path,nextText);
      return;
    }
    /* Table cell click-to-edit */
    const cellEl=ev.target.closest('[data-obs-cell-line]');
    if(cellEl&&state?.note&&!state.editor&&!ev.target.closest('a,button,input,img')){
      if(cellEl.querySelector('.obs-inline-ed'))return;
      const idx=+cellEl.dataset.obsCellLine,col=+cellEl.dataset.obsCellCol;
      const raw=String(state.note.text||'');
      const lines=raw.replace(/\r\n?/g,'\n').split('\n');
      if(lines[idx]===undefined)return;
      const parseCells=line=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim());
      const cells=parseCells(lines[idx]);
      const origVal=cells[col]??'';
      const origHtml=cellEl.innerHTML;
      const inp=document.createElement('textarea');
      inp.rows=1;inp.className='obs-inline-ed';
      inp.style.minWidth='48px';
      inp.value=origVal;
      cellEl.innerHTML='';cellEl.append(inp);
      const autoSize=()=>{inp.style.height='auto';inp.style.height=inp.scrollHeight+'px'};
      autoSize();
      inp.focus();
      inp.setSelectionRange(inp.value.length,inp.value.length);
      inp.addEventListener('input',autoSize);
      let done=false;
      const finish=save=>{
        if(done)return;done=true;
        const val=inp.value.replace(/\r?\n/g,' ').replace(/\|/g,'/').trim();
        if(!save||val===origVal){cellEl.innerHTML=origHtml;return}
        const curRaw=String(state.note.text||'');
        const curEol=curRaw.includes('\r\n')?'\r\n':'\n';
        const curLines=curRaw.replace(/\r\n?/g,'\n').split('\n');
        const curCells=parseCells(curLines[idx]||'');
        while(curCells.length<=col)curCells.push('');
        curCells[col]=val;
        curLines[idx]='| '+curCells.join(' | ')+' |';
        const nextText=curLines.join(curEol);
        state.note.text=nextText;
        cellEl.innerHTML=obsMdInline(val);
        obsidianQuickSave(state,state.note.path,nextText);
      };
      inp.addEventListener('keydown',ke=>{
        if(ke.key==='Enter'&&!ke.shiftKey){ke.preventDefault();finish(true)}
        else if(ke.key==='Escape'){ke.preventDefault();finish(false)}
      });
      inp.addEventListener('blur',()=>finish(true));
      return;
    }
    /* Obsidian-style click-to-edit directly on any line without opening the full editor */
    const edEl=ev.target.closest('[data-obs-edit-line]');
    if(edEl&&state?.note&&!state.editor&&!ev.target.closest('a,button,input,.obs-wiki,.obs-dots,.obs-cb,.obs-fold')){
      if(edEl.querySelector('.obs-inline-ed'))return;
      const idx=+edEl.dataset.obsEditLine;
      const kind=edEl.dataset.obsEditKind||'text';
      const raw=String(state.note.text||'');
      const eol=raw.includes('\r\n')?'\r\n':'\n';
      const lines=raw.replace(/\r\n?/g,'\n').split('\n');
      if(lines[idx]===undefined)return;
      const origLine=lines[idx];
      let prefix='',body=origLine;
      if(kind==='list'){
        const lm=/^([ \t]*(?:\d+\.|[-*+])[ \t]+(?:\[[ xX]\]\s*)?)(.*)$/.exec(origLine);
        if(lm){prefix=lm[1];body=lm[2]}
      }else if(kind==='head'){
        const hm=/^([ \t]*#{1,6}\s+)(.*)$/.exec(origLine);
        if(hm){prefix=hm[1];body=hm[2]}
      }else if(kind==='quote'){
        const qm=/^(\s*>\s?)(.*)$/.exec(origLine);
        if(qm){prefix=qm[1];body=qm[2]}
      }
      const origHtml=edEl.innerHTML;
      const inp=document.createElement('textarea');
      inp.rows=1;
      inp.className='obs-inline-ed';
      inp.value=body;
      edEl.innerHTML='';
      edEl.append(inp);
      const autoSize=()=>{inp.style.height='auto';inp.style.height=inp.scrollHeight+'px'};
      autoSize();
      inp.focus();
      inp.setSelectionRange(inp.value.length,inp.value.length);
      inp.addEventListener('input',autoSize);
      let finished=false;
      const finish=save=>{
        if(finished)return;
        finished=true;
        const val=inp.value.replace(/\r?\n/g,' ');
        if(!save||val===body){edEl.innerHTML=origHtml;return}
        const curRaw=String(state.note.text||'');
        const curEol=curRaw.includes('\r\n')?'\r\n':'\n';
        const curLines=curRaw.replace(/\r\n?/g,'\n').split('\n');
        curLines[idx]=prefix+val;
        const nextText=curLines.join(curEol);
        state.note.text=nextText;
        edEl.innerHTML=obsMdInline(val)+(kind==='list'||(kind==='head'&&edEl.closest('.obs-sec')?.querySelector('.obs-sec-body'))?'<span class="obs-dots">…</span>':'');
        obsidianQuickSave(state,state.note.path,nextText);
      };
      inp.addEventListener('keydown',ke=>{
        if(ke.key==='Enter'&&!ke.shiftKey){ke.preventDefault();finish(true)}
        else if(ke.key==='Escape'){ke.preventDefault();finish(false)}
      });
      inp.addEventListener('blur',()=>finish(true));
    }
  });
}
const OBS_CLOUD_MAX_NOTES=800,OBS_NOTE_MAX_BYTES=250000,OBS_CLOUD_TOTAL_BYTES=1024*1024*1024;
function obsFmtBytes(b){
  const n=Math.max(0,Number(b)||0);
  if(n>=1024*1024*1024)return (n/(1024*1024*1024)).toFixed(2)+' GB';
  if(n>=1024*1024)return (n/(1024*1024)).toFixed(1)+' MB';
  if(n>=1024)return (n/1024).toFixed(1)+' KB';
  return n+' B';
}
let OBS_DEV_EST=null;
if(navigator.storage?.estimate){navigator.storage.estimate().then(e=>{OBS_DEV_EST=e}).catch(()=>{})}
function obsStorageBarHTML(folder){
  const notes=folder?.notes||[];
  const cnt=notes.length,cntLeft=Math.max(0,OBS_CLOUD_MAX_NOTES-cnt);
  const cntPct=Math.min(100,Math.round(cnt/OBS_CLOUD_MAX_NOTES*100));
  const cloudBytes=notes.reduce((a,n)=>a+((n.size||0)<=OBS_NOTE_MAX_BYTES?(n.size||0):0),0);
  const bigCount=notes.filter(n=>(n.size||0)>OBS_NOTE_MAX_BYTES).length;
  const cloudPct=Math.min(100,Math.max(cloudBytes?1:0,Math.round(cloudBytes/OBS_CLOUD_TOTAL_BYTES*100)));
  const cloudLeft=Math.max(0,OBS_CLOUD_TOTAL_BYTES-cloudBytes);
  const devU=OBS_DEV_EST?.usage||0,devQ=OBS_DEV_EST?.quota||0;
  const devPct=devQ?Math.min(100,Math.max(devU?1:0,Math.round(devU/devQ*100))):0;
  return `<div class="obs-quota" aria-label="Obsidian storage limits">
    <div class="obs-q-item">
      <div class="obs-q-top"><b>Cloud notes</b><span>${cnt} / ${OBS_CLOUD_MAX_NOTES}</span></div>
      <div class="obs-q-bar${cntPct>90?' bad':cntPct>75?' warn':''}"><i style="width:${cntPct}%"></i></div>
      <span class="obs-q-sub">${cntLeft} left · max 250 KB/note${bigCount?` · ${bigCount} local-only`:''}</span>
    </div>
    <div class="obs-q-item">
      <div class="obs-q-top"><b>Cloud storage</b><span>${obsFmtBytes(cloudBytes)} / 1 GB</span></div>
      <div class="obs-q-bar${cloudPct>85?' bad':cloudPct>65?' warn':''}"><i style="width:${cloudPct}%"></i></div>
      <span class="obs-q-sub">${obsFmtBytes(cloudLeft)} left · .md text only</span>
    </div>
    ${devQ?`<div class="obs-q-item">
      <div class="obs-q-top"><b>Device storage</b><span>${obsFmtBytes(devU)} / ${obsFmtBytes(devQ)}</span></div>
      <div class="obs-q-bar${devPct>85?' bad':devPct>65?' warn':''}"><i style="width:${devPct}%"></i></div>
      <span class="obs-q-sub">${obsFmtBytes(Math.max(0,devQ-devU))} left on this device</span>
    </div>`:''}
  </div>`;
}
function obsNoteSizeBadge(text){
  const bytes=new Blob([String(text||'')]).size;
  const left=Math.max(0,OBS_NOTE_MAX_BYTES-bytes);
  const over=bytes>OBS_NOTE_MAX_BYTES;
  return `<span class="obs-q-sub" style="color:${over?'var(--no)':bytes>OBS_NOTE_MAX_BYTES*0.8?'#f2a654':'var(--mut)'}">${obsFmtBytes(bytes)} / 250 KB (${over?'local-only, over cloud limit':obsFmtBytes(left)+' left'})</span>`;
}
function obsidianDraw(state){
  if(VIEW!=='obsidian'||state!==obsidianState||state.owner!==obsidianOwner())return;
  const folder=state.folder,focus=document.activeElement?.id==='obs-query',note=state.note,ed=state.editor;
  const pendN=(folder?.notes||[]).filter(n=>n.pending).length;
  const dirs=[...new Set((folder?.notes||[]).map(n=>n.path.includes('/')?n.path.slice(0,n.path.lastIndexOf('/')):'').filter(Boolean))].sort();
  const mainSection=folder?`<section class="zone obs-preview">
      <div class="obs-tbar">
        <input id="obs-query" type="search" value="${esc(state.query)}" placeholder="Search notes or folders…" aria-label="Search notes or folders">
        <button type="button" class="chip nt-pre" data-a="obs-exp-all" title="Expand all folders">Expand</button>
        <button type="button" class="chip nt-pre" data-a="obs-col-all" title="Collapse all folders">Collapse</button>
      </div>
      <div id="obs-list" class="obs-ftree"></div>
    </section>`:'';
  app.innerHTML=`<div class="dashboard-head ov-head-row"><div><h2 style="display:flex;align-items:center;gap:8px">${ic('obsidian')} <span>Obsidian</span></h2><p class="mut">${folder?`${esc(folder.name)} · ${folder.notes.length} note${folder.notes.length===1?'':'s'}${pendN?` · ${pendN} pending`:''}`:'Two-way Markdown notes &amp; cloud backup'}</p></div>
    <div class="row"><button type="button" class="btn ov-hico" data-a="obs-new" title="New Markdown note" aria-label="New Markdown note">＋</button><button type="button" class="btn alt ov-hico" data-a="projects" title="Back to Projects" aria-label="Back to Projects">${ic('folder')}</button></div></div>
    <div class="lf-bar"><div class="lf-bar-info"><b>${folder?.handle?`Linked vault: ${esc(folder.name)}`:folder?`☁️ Cloud vault: ${esc(folder.name)}`:mobileNav.matches?'☁️ Phone Cloud Sync (no local folder needed)':'Obsidian vault folder'}</b>${mobileNav.matches&&!folder?.handle?'<span class="lf-path">Tap 🔄 to pull notes uploaded from your laptop</span>':lfDefault(OBS_DEF_PATH,'').tx||(folder?'':'<span class="lf-path">Pick the folder that holds your Obsidian notes.</span>')}</div>
      <div class="lf-bar-acts">
        ${mobileNav.matches&&!folder?.handle?'':`<button type="button" class="chip ov-ic" data-a="obs-copy-path" title="Copy default vault path" aria-label="Copy default vault path">${ic('copy')}</button>`}
        <button type="button" class="chip ov-ic" data-a="obs-sync"${state.busy?' disabled':''} title="${folder?.handle?'Sync with Obsidian & cloud':'Sync from cloud backup'}" aria-label="Sync Obsidian notes">${ic('refresh')}</button>
        ${mobileNav.matches&&!folder?.handle?'':`<button type="button" class="btn alt ov-hico" data-a="obs-link"${state.busy?' disabled':''} title="${folder?.handle?'Change Obsidian folder':'Link Obsidian folder'}" aria-label="${folder?.handle?'Change Obsidian folder':'Link Obsidian folder'}">${ic('folder')}</button>`}
        ${folder?`<button type="button" class="chip ov-ic" data-a="obs-unlink"${state.busy?' disabled':''} title="Unlink folder" aria-label="Unlink folder">✕</button>`:''}
      </div>
    </div>
    ${obsStorageBarHTML(folder)}
    <input id="obs-folder" type="file" webkitdirectory multiple hidden>
    ${state.message?`<p class="mut ov-msg" role="status">${esc(state.message)}</p>`:''}
    ${mainSection}`;
  if(folder)obsidianRows(state);
  document.getElementById('obs-pop-bd')?.remove();
  if(ed||note){
    const bd=document.createElement('div');bd.id='obs-pop-bd';bd.className='ov-mbd';
    if(ed){
      const curDir=ed.folder||'';
      const isCustom=curDir==='__custom__'||(curDir&&!dirs.includes(curDir));
      const tab=ed.tab||'visual';
      bd.innerHTML=`<div class="ov-mcard obs-pop-card" role="dialog" aria-modal="true" aria-label="${ed.isNew?'New Obsidian note':'Edit note'}">
        <div class="obs-vhead" style="margin-bottom:0">
          <div class="row" style="align-items:center;gap:8px"><h3 style="margin:0">${ed.isNew?'New Obsidian note':'Edit note'}</h3></div>
          <div class="row" style="gap:8px;align-items:center">
            <div class="tt-seg" role="group" aria-label="Editor view">
              <button type="button" class="${tab==='visual'?'on':''}" data-a="obs-ed-tab" data-v="visual">Visual</button>
              <button type="button" class="${tab==='write'?'on':''}" data-a="obs-ed-tab" data-v="write">Markdown</button>
              <button type="button" class="${tab==='preview'?'on':''}" data-a="obs-ed-tab" data-v="preview">Preview</button>
            </div>
            <button type="button" class="ov-mx" data-a="obs-ed-cancel" aria-label="Close">✕</button>
          </div>
        </div>
        <div class="obs-pop-scroll">
          <div class="obs-ed-grid" style="margin-top:0">
            ${ed.isNew?`<div class="obs-ed-tpls"><span class="mut" style="font-size:12px;font-weight:600">Template:</span>
              <button type="button" class="chip" data-a="obs-ed-tpl" data-v="blank">Blank</button>
              <button type="button" class="chip" data-a="obs-ed-tpl" data-v="reminder">Reminder</button>
              <button type="button" class="chip" data-a="obs-ed-tpl" data-v="guide">Study Guide</button>
              <button type="button" class="chip" data-a="obs-ed-tpl" data-v="instruction">Instruction</button>
            </div>
            <div class="obs-ed-row">
              <label class="field">Folder<select id="obs-ed-folder"><option value=""${!curDir?' selected':''}>Vault root</option>${dirs.map(d=>`<option value="${esc(d)}"${curDir===d?' selected':''}>${esc(d)}</option>`).join('')}<option value="__custom__"${isCustom?' selected':''}>+ Custom folder…</option></select></label>
              <label class="field">File name (.md)<input id="obs-ed-name" type="text" maxlength="100" placeholder="e.g. Week 9 Study Plan" value="${esc(ed.name||'')}"></label>
            </div>
            <label class="field" id="obs-ed-cwrap"${isCustom?'':' hidden'}>Custom folder path<input id="obs-ed-custom" type="text" maxlength="120" placeholder="e.g. N_Year 2 Sem 2/AML" value="${esc(isCustom&&curDir!=='__custom__'?curDir:'')}"></label>`
            :`<p class="mut" style="margin:0;font-size:12.5px">Editing: <b>${esc(ed.origPath)}</b></p>`}
            ${tab==='visual'?obsVisualEditorHTML(ed.text||''):tab==='preview'?`<div class="obs-ed-pv obs-md">${obsMd(ed.text||'*Nothing to preview yet.*')}</div>`:`<textarea id="obs-ed-text" class="obs-ed-ta" placeholder="Write Markdown notes, checklists (- [ ]), guides, or reminders…">${esc(ed.text||'')}</textarea>`}
          </div>
        </div>
        <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-top:8px;border-top:1px solid var(--line)">
          <div style="display:grid;gap:2px"><small class="mut">${folder?.handle?'Writes directly to your Obsidian folder':'Saves to cloud · writes to Obsidian when laptop syncs'}</small>${obsNoteSizeBadge(ed.text||'')}</div>
          <div class="row" style="gap:8px"><button type="button" class="btn alt" data-a="obs-ed-cancel">Cancel</button><button type="button" class="btn" data-a="obs-ed-save"${state.busy?' disabled':''}>Save to Obsidian</button></div>
        </div>
      </div>`;
      document.body.append(bd);
      obsBindVisualEditor(bd.querySelector('#obs-ved'),state);
      obsBindMdInteractions(bd.querySelector('.obs-md'),state);
    }else if(note){
      const vaultName=folder?.name||'Obsidian Note Taker (NYP Edition)';
      const obsUri=`obsidian://open?vault=${encodeURIComponent(vaultName)}&file=${encodeURIComponent(note.path.replace(/\.md$/i,''))}`;
      bd.innerHTML=`<div class="ov-mcard obs-pop-card" role="dialog" aria-modal="true" aria-label="${esc(note.path)}">
        <div class="obs-vhead" style="margin-bottom:0">
          <div style="min-width:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <h3 style="margin:0;font-size:18px">${esc(note.path.split('/').pop().replace(/\.md$/i,''))}</h3>
            ${note.pending?'<span class="obs-pend">Pending laptop write</span>':obsCloudReady()?'<span class="obs-sync-tag">Cloud backed up</span>':''}
            ${obsNoteSizeBadge(note.text||'')}
          </div>
          <div class="obs-pop-acts">
            <button type="button" class="btn alt obs-pbtn" id="obs-pop-fold-all" title="Expand or collapse all sections">Expand all</button>
            <a class="btn alt obs-pico" href="${obsUri}" title="Open in Obsidian app" aria-label="Open in Obsidian app" style="text-decoration:none">${ic('obsidian')}</a>
            <button type="button" class="btn obs-pbtn" data-a="obs-quiz" title="${PROJ?'Write quiz questions from this note into '+esc(PROJ.name):'Make a quiz from this note'}">Make quiz</button>
            <button type="button" class="ov-mx obs-pico" data-a="obs-list" aria-label="Close">✕</button>
          </div>
        </div>
        <p class="obs-note-path" style="margin:-6px 0 0">${esc(note.path)} · <span class="mut">Click any line to edit directly</span></p>
        <div class="obs-pop-scroll">
          <div class="obs-content obs-md" style="margin-top:4px">${obsMd(note.text)}</div>
          <form class="obs-qadd" id="obs-qadd-form">
            <input id="obs-qadd-in" type="text" placeholder="Quick add task or note at bottom…" autocomplete="off">
            <button type="submit" class="chip nt-pre" data-qkind="task">＋ Task</button>
            <button type="button" class="chip nt-pre" id="obs-qadd-line">＋ Line</button>
          </form>
        </div>
      </div>`;
      document.body.append(bd);
      obsBindMdInteractions(bd.querySelector('.obs-md'),state);
      obsHydrateImages(bd.querySelector('.obs-md'),state);
      if(mobileNav.matches&&history.state?.v!=='obs-pop'){try{history.pushState({lilGuard:2,act:1,v:'obs-pop'},'')}catch{}}
      const runQuickAdd=asTask=>{
        const inp=bd.querySelector('#obs-qadd-in');
        const txt=(inp?.value||'').trim();if(!txt||!state.note)return;
        const curRaw=String(state.note.text||'');
        const curEol=curRaw.includes('\r\n')?'\r\n':'\n';
        const line=(asTask?'- [ ] ':'')+txt;
        const nextText=curRaw?(curRaw.endsWith('\n')?curRaw+line:curRaw+curEol+line):line;
        state.note.text=nextText;
        inp.value='';
        const mdBox=bd.querySelector('.obs-md');
        if(mdBox)mdBox.innerHTML=obsMd(nextText);
        obsidianQuickSave(state,state.note.path,nextText);
      };
      bd.querySelector('#obs-qadd-form')?.addEventListener('submit',ev=>{ev.preventDefault();runQuickAdd(true)});
      bd.querySelector('#obs-qadd-line')?.addEventListener('click',()=>runQuickAdd(false));
      bd.querySelector('#obs-pop-fold-all')?.addEventListener('click',ev=>{
        const btn=ev.currentTarget;
        const items=[
          ...[...bd.querySelectorAll('.obs-md .obs-sec')].filter(s=>s.querySelector(':scope>.obs-sec-body')),
          ...[...bd.querySelectorAll('.obs-md .obs-li')].filter(li=>li.querySelector(':scope>.obs-tree'))
        ];
        const anyFolded=items.some(el=>el.classList.contains('folded'));
        items.forEach(el=>el.classList.toggle('folded',!anyFolded));
        btn.textContent=anyFolded?'Collapse all':'Expand all';
      });
    }
    if(ed)bd.addEventListener('input',()=>{ed.dirty=true});
    bd.addEventListener('click',ev=>{
      const out=()=>{state.openPath=null;state.note=null;state.editor=null;bd.remove()};
      const actBtn=ev.target.closest('[data-a]');
      if(ed?.dirty&&(ev.target===bd||actBtn?.dataset.a==='obs-ed-cancel')){ev.preventDefault();ev.stopPropagation();askUnsaved(bd,()=>obsidianAction('obs-ed-save',''),out);return}
      if(ev.target===bd){out();return}
      if(actBtn&&actBtn.dataset.a.startsWith('obs-')){ev.preventDefault();obsidianAction(actBtn.dataset.a,actBtn.dataset.v||'')}
    });
  }
  if(focus)document.getElementById('obs-query')?.focus({preventScroll:true});
}
