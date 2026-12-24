// Temporary text sessions are isolated from Revi's saved chat, narration and study context.
(function () {
  function open({root, question, provider, source, esc, onClose}) {
    const dialog = document.createElement('dialog');
    const history = [];
    dialog.className = 'noe-session'; dialog.setAttribute('aria-labelledby', 'noe-session-label');
    dialog.innerHTML = `<header><b id="noe-session-label">18+ · Temporary chat</b><button type="button" class="noe-chip" data-end>End chat</button></header>
      <p>Text only. Closing clears this chat from Revi. Rankings use p1 and may use your hosted connection. Other questions go to ${esc(provider?.name || 'your selected AI')}, which may retain requests.</p>
      <div class="noe-picks"><button class="noe-chip" data-rank="videos">Most watched</button><button class="noe-chip" data-rank="weekly">Weekly picks</button><button class="noe-chip" data-rank="people">Popular performers</button></div>
      <section role="log" aria-live="polite"></section>
      <form><input autocomplete="off" maxlength="1600" aria-label="Temporary question" placeholder="Ask about adult media…" required><button type="submit" class="noe-chip">Ask</button></form>`;
    const form = dialog.querySelector('form'), input = form.querySelector('input'), log = dialog.querySelector('section');
    let task;
    const close = () => {
      if (!dialog.isConnected) return;
      onClose(); task?.abort(); history.length = 0; dialog.close(); dialog.remove();
    };
    dialog.querySelector('[data-end]').onclick = close;
    dialog.oncancel = close;
    dialog.onkeydown = e => e.stopPropagation();
    const append = (message, user = false) => {
      const line = document.createElement('div'); line.textContent = message;
      if (user) line.className = 'question';
      log.append(line); log.scrollTop = log.scrollHeight; return line;
    };
    async function run(q, rank) {
      if (task || !q) return;
      const controller = task = new AbortController();
      const buttons = dialog.querySelectorAll('[data-rank],form button');
      buttons.forEach(b => b.disabled = true);
      append(q, true);
      const answer = append(rank ? 'Checking p1…' : 'Preparing reply…');
      try {
        if (rank) {
          const result = await reviRanking(rank, controller.signal, source());
          if (!dialog.isConnected) return;
          answer.textContent = result.label;
          const list = document.createElement('ol');
          for (const row of result.items) {
            const li = document.createElement('li'), a = document.createElement('a');
            a.href = row.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = row.label;
            li.append(a); list.append(li);
          }
          answer.append(list);
          if (result.note) answer.append(result.note);
        } else {
          if (!provider) { answer.textContent = 'Connect an AI in Settings to ask questions. Rankings still work.'; return; }
          const message = { role: 'user', content: q };
          const messages = [...history.slice(-6), message].map((m, i) => i ? m : { ...m, content:
            'You are Revi. Answer adult media questions about consenting adults in concise, non-graphic terms. Distinguish taste from verified rankings. Do not invent statistics or claim live access. For charts suggest the ranking buttons.\n' + m.content });
          const result = await provider.ask(messages, controller.signal);
          if (!dialog.isConnected) return;
          const text = String(result?.text || '').trim(); if (!text) throw Error();
          answer.textContent = text; history.push(message, { role: 'assistant', content: text });
        }
      } catch {
        answer.textContent = rank ? 'Could not verify a ranking from p1. Check your connection and try again.' : 'The selected AI could not reply. No other provider was tried.';
      } finally {
        task = null; buttons.forEach(b => b.disabled = false);
        log.scrollTop = Math.max(0, answer.offsetTop);
      }
    }
    dialog.querySelectorAll('[data-rank]').forEach(b => b.onclick = () => run(b.textContent, b.dataset.rank));
    form.onsubmit = e => {
      e.preventDefault(); const q = input.value.trim(); if (!q || task) return;
      const rank = rankIntent(q);
      input.value = ''; run(q, rank);
    };
    input.value = question;
    root.append(dialog); dialog.showModal();
    input.focus();
    return close;
  }
  function rankIntent(q) {
    if (!/\b(top|best|most|popular|trending|recommend\w*|ranking\w*|everyone|watch|weekly|hot)\b/i.test(q)) return '';
    if (/\b(performers?|actress(?:es)?|porn\s*stars?|stars?)\b/i.test(q)) return 'people';
    if (/\b(hentai|ggg-h|animated|animation)\b/i.test(q)) return /\b(week|weekly|trending)\b/i.test(q) ? 'weekly' : 'videos';
    return '';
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
          rows.push({label:name,href:new URL(path,base).href});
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
    const weekly=kind==='weekly',url=new URL('api/v2/video/search/',base);
    url.search=new URLSearchParams({query:'hentai',page:1,per_page:20,order:weekly?'top-weekly':'most-popular',format:'json'});
    const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
    if(!r.ok)throw Error();
    const data=await r.json(),items=[],seen=new Set();
    for(const v of data.videos){
      if(!/^[a-z0-9]{5,32}$/i.test(v.id)||seen.has(v.id)||typeof v.title!=='string'||!v.title.trim())continue;
      seen.add(v.id);
      const views=Number(v.views),label=v.title.trim().slice(0,120);
      items.push({label:label+(Number.isFinite(views)?' · '+views.toLocaleString('en-US')+' total views':''),href:base+'video-'+v.id+'/'});
      if(items.length===5)break;
    }
    if(!items.length)throw Error();
    return {label:'p1 · ggg-h · '+(weekly?'Weekly picks':'Most popular'),items,note:'Source order. View counts cover all time.'};
  }

  window.reviSession = { open };
})();
