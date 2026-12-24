function settingsProvider(){
  const current=provNow();
  const shown=p=>p==='lmstudio'?LMS_OK:!!PROVS[p]?.key&&!PROVS[p].hidden;
  return shown(SETP)?SETP:shown(current)?current:'gemini';
}
const folderSyncOn=()=>ls.get('amlq-folder-sync-on',true)!==false;
const folderSyncMs=()=>Number(ls.get('amlq-folder-sync-ms',86400000))||86400000;
const folderSyncLbl=()=>{const m=folderSyncMs();return m<=900000?'15 min':m<=3600000?'1 hr':m<=21600000?'6 hr':m<=86400000?'1 day':'3 days'};
function folderSyncSettings(){
  const on=folderSyncOn(),ms=folderSyncMs();
  const opts=[[900000,'15 min'],[3600000,'1 hr'],[21600000,'6 hr'],[86400000,'1 day'],[259200000,'3 days']];
  return `<div class="gap"></div><section class="zone">
    <div class="set-row"><div><h3>📁 Folder auto-sync</h3><p class="mut">Linked folders also sync once each time you open the site. Applies only to linked local <b>Tracker</b> (.md tracker folder) and <b>Obsidian</b> (vault folder). Timetable, Projects, Notes, and Quizzes always sync automatically to the cloud.</p></div>
      <div class="chips"><button type="button" class="chip${on?' on':''}" aria-pressed="${on}" data-a="fsync-on" data-v="1">On</button><button type="button" class="chip${!on?' on':''}" aria-pressed="${!on}" data-a="fsync-on" data-v="0">Off</button></div>
    </div>
    ${on?`<div class="set-row" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><div><b>Sync interval</b><p class="mut" style="margin:2px 0 0;font-size:12.5px">How often linked folders check for changes automatically (you can always tap ↻ manually).</p></div>
      <div class="chips">${opts.map(([v,l])=>`<button type="button" class="chip${ms===v?' on':''}" aria-pressed="${ms===v}" data-a="fsync-ms" data-v="${v}">${l}</button>`).join('')}</div>
    </div>`:''}
  </section>`;
}
let SETTAB=ls.get('amlq-settab','look');
function connectionServiceCard(icon,title,usedBy,desc,url,extra='',connected=!!url){
  const hostOf=u=>{try{return new URL(u).host}catch{return String(u||'Not configured')}};
  const ok=connected;
  const isUrl=/^https?:\/\//i.test(url||''),hide=icon!=='mic'&&accountRole()!=='superadmin'; // server addresses are for the owner
  return `<div class="feat-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;min-width:0;overflow:hidden">
    <div style="display:grid;gap:6px;min-width:0">
      <div style="display:flex;align-items:center;gap:8px;min-width:0">
        <span style="flex:none;display:inline-flex;align-items:center;color:var(--ink)">${ic(icon)}</span>
        <b style="flex:1;min-width:0;font-size:14px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(title)}">${title}</b>
        <span style="width:8px;height:8px;border-radius:50%;flex:none;background:${ok?'var(--ok)':'var(--mut)'}" title="${ok?'Connected':'Not configured'}"></span>
      </div>
      <p class="mut" style="margin:0;font-size:12px;line-height:1.45"><b style="color:var(--ink)">${usedBy}</b> · ${desc}</p>
      <div class="mut" style="font-size:11px;font-family:monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.75" title="${esc(hide?'':url||'Not configured')}">${hide?(ok?'Connected':'Not connected'):esc(hostOf(url))}</div>
    </div>
    <div style="display:flex;gap:6px;align-items:center;min-width:0">
      ${hide?'':`<button type="button" class="chip${isUrl?' on':''}" data-a="conn-copy" data-v="${esc(url||'')}" style="flex:1;min-width:0;justify-content:center;min-height:36px;padding:6px 12px;white-space:nowrap"${isUrl?'':' disabled'}>${isUrl?'Copy URL':'Not set'}</button>`}
      ${extra}
    </div>
  </div>`;
}
function connectionsSettingsHTML(){
  const uid=SY.user&&!SY.user.isAnonymous?SY.user.uid:'';
  const kmCfg=uid?ls.get(kmSettingsKey(uid),null):null;
  const kmUrl=kmCfg?.endpoint||'';
  const pushUrl=typeof ntPushUrl==='function'?ntPushUrl():'';
  const mgOnline=String(ls.get(MG_PROXY_KEY,MG_DEFAULT_PROXY)||'').trim();
  const mgPriv=typeof mgOtherOwner==='function'&&mgOtherOwner()&&typeof mgOtherConfig==='function'?mgOtherConfig():null;
  return `<div class="gap"></div><section id="ggg-connection-settings" class="zone ggg-connection" hidden></section><div class="gap"></div><section class="zone" style="display:grid;gap:12px">
    <div>
      <h3 style="margin:0 0 2px">Connected Services &amp; Relays</h3>
      <p class="mut" style="margin:0;font-size:12.5px">Background servers and Cloudflare Workers powering LockInLah. Locked to prevent accidental edits — click Copy URL anytime.</p>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px">
      ${connectionServiceCard('mic','Phone Mic Relay','K Sing (Phone Mic)','Streams audio from your phone mic to your laptop.',kmUrl)}
      ${connectionServiceCard('bell','Push Worker','Alerts &amp; Nudges','Delivers reminders even when the app is closed.',pushUrl,'<button type="button" class="chip nt-ic" data-a="conn-push-sync" title="Sync push reminders" aria-label="Sync push reminders" style="width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;padding:0!important;display:inline-flex;align-items:center;justify-content:center;flex:none">'+ic('refresh').replace('class="svi"','class="svi" style="margin:0!important"')+'</button>')}
      ${connectionServiceCard('book','Manga &amp; Media Worker','Manga, K-Sing &amp; Video','Loads online manga chapters, YouTube lookups &amp; scans.',mgOnline)}
      ${mgPriv?connectionServiceCard('lock','Private Catalog Worker','Manga (Private)','Connects your synced private reading catalogs.',mgPriv.endpoint||(mgPriv.gallery?'Connected (gallery)':'')):''}
      <div id="ggg-connection-card" hidden></div>
      ${bonusQuizOwner()?awDownloaderSettingsHTML():''}
    </div>
  </section>`;
}
function settings(){VIEW='settings';RV=null;const g={look:designSettingsHTML()+appearance()+fabSettingsHTML(),study:'',features:featuresSettings(),ai:'',connections:connectionsSettingsHTML(),account:''};let h=`<div class="gap"></div><section class="zone"><div class="set-row"><div><h3>💬 Chat history</h3><p class="mut">Auto-delete Revi chat messages after a while.</p></div>
    <div class="chips">${[[0,'Keep'],[1,'1 day'],[7,'7 days'],[30,'30 days']].map(([d,l])=>`<button class="chip ${ls.get(CHAT_RETENTION,0)===d?'on':''}" aria-pressed="${ls.get(CHAT_RETENTION,0)===d}" data-a="chat-ret" data-v="${d}">${l}</button>`).join('')}</div></div></section>`;const chatHist=h;h='';g.account=syncHTML();
    if(!(window.claude&&window.claude.use)){
      if(OLLAMA_LOCAL)h+=ollamaSettings();
      const cur=provNow(),pv=settingsProvider(),P_=PROVS[pv],lms=pv==='lmstudio',key=lms?'':ls.get(P_.key,''),spare=cur==='lmstudio'?provChain()[0]:'';
      const provList=[...(LMS_OK?[['lmstudio',PROVS.lmstudio]]:[]),...Object.entries(PROVS).filter(([k,v])=>!v.hidden)];
      const providerCard=([k,v])=>{const has=!!v.key&&!!ls.get(v.key,''),st=cur===k?['use',k==='lmstudio'?'Selected':'In use']:k===spare?['key','Backup']:has?['key','Key saved']:['',v.local?'Not in use':'No key'];return `<button type="button" class="ai-prov ${pv===k?'on':''}" data-prov="${k}" aria-pressed="${pv===k}"><b>${esc(v.name)}</b><small>${v.local?'Free · this laptop':v.free?'Free':'Paid'}</small><span class="ai-st ${st[0]}">${st[1]}</span></button>`};
      const paid=provList.filter(([,v])=>!v.local&&!v.free);
      const primary=provList.filter(([,v])=>v.local||v.free);
      h+=`<div class="gap"></div><section class="zone ai-set"><h3 id="ai-today-title" style="margin:0">AI</h3><p class="ai-sub">${aiTodayLine()}</p>
      <div class="ai-provs" role="group" aria-label="AI providers">${primary.map(providerCard).join('')}</div>
      ${paid.length?`<details class="ai-more" ${paid.some(([k])=>k===pv)?'open':''}><summary>Paid providers</summary>
        <div class="ai-provs" role="group" aria-label="Paid providers">${paid.map(providerCard).join('')}</div></details>`:''}
      <div class="ai-detail">${lms?lmStudioSettings():`<p class="mut ai-cost">${esc(P_.cost)}</p>`}`;
      if(lms);else if(key){h+=`<div class="ai-keyrow"><span class="ai-key">${esc(P_.name)} key …${esc(String(key).slice(-4))}</span><div class="ai-acts">${cur!==pv?`<button class="btn" data-a="guse">Use ${esc(P_.name)}</button>`:''}<button class="chip" data-a="gtest">Test</button><button class="chip" data-a="gdel">Remove</button></div></div>${modelSel(pv)}`
        +(ISADMIN?`<div class="ai-sw"><button type="button" class="ai-toggle ${aiUnfiltered()?'on':''}" role="switch" aria-checked="${aiUnfiltered()}" data-a="ai-unf" aria-label="Lowest safety filter"></button><div><b>Lowest safety filter</b> <span class="tag">Admin</span><small>${pv==='gemini'?"Gemini's adjustable filters off. Google's fixed limits stay.":'Answers directly. '+esc(P_.name)+' models keep their built-in limits.'}</small></div></div>`:'')}
      else h+=`<p class="ai-steps">Get a key at <a href="${P_.get}" target="_blank" rel="noopener">${esc(P_.where)}</a>${P_.free?'':' (add some credits)'}, then paste it here.</p>
      <div class="row"><input type="password" id="gkey" placeholder="Paste your ${esc(P_.name)} API key" aria-label="${esc(P_.name)} API key" autocomplete="off" style="flex:1 1 240px"><button class="btn" data-a="gsave">Save key</button></div>`;
      h+=`</div>`;
      h+=`<p class="mut ai-msg" id="gmsg" style="margin-top:8px">${esc(GMSG)}</p>`;
      const mAI=mgVoiceAI(),hasG=!!ls.get(GKEY,''),hasOR=!!ls.get(PROVS.openrouter.key,'');
      h+=`<div class="ai-voice"><div><b>Manga voice-over</b><small>${mAI==='lmstudio'?'LM Studio reads the page with Gemma 3 12B when available or your selected vision model. Your browser speaks the dialogue.':mAI==='openrouter'?(hasOR?'OpenRouter reads the page, your browser speaks it.':'Save an OpenRouter key first.'):(hasG?'Gemini reads and speaks the page.':'Save a Gemini key first.')}</small></div>
        <select id="mg-voice-provider" aria-label="Manga voice-over provider">${[...(LMS_OK?[['lmstudio','LM Studio']]:[]),['gemini','Gemini'],['openrouter','OpenRouter']].map(([v,l])=>`<option value="${v}"${mAI===v?' selected':''}>${l}</option>`).join('')}</select></div></section>`;
      g.ai=h;h='';
    }
  if((!GATE||trackerUser())&&!(window.claude&&window.claude.use)){
      const snaps=AUTO_BAK_LIST,cfg=autoBakCfg(),tod=ntTodayIso();
      const latest=snaps[0];
      const latestTxt=latest?new Date(latest.at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'None yet';
      const freqs=[['off','Off'],['2daily','2× / day'],['daily','Daily'],['2weekly','2× / wk'],['weekly','Weekly']];
      const dayPresets=[7,14,30,90];
      g.account+=`<div class="gap"></div><section class="zone">
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <h3 style="margin:0">Automatic backups</h3>
            <span class="tag" style="${cfg.freq==='off'?'color:var(--mut)':'background:var(--okz);color:var(--ok)'}">${cfg.freq==='off'?'Paused':'✓ Active · '+esc(latestTxt)}</span>
          </div>
          <button type="button" class="btn alt" data-a="auto-bak-now" style="min-height:32px;padding:4px 12px;font-size:12px">Back up now</button>
        </div>
        <div class="ab-cfg">
          <div class="ab-row">
            <span class="ab-lbl">Frequency</span>
            <div class="project-strip" role="group" aria-label="Backup frequency" style="width:fit-content">
              ${freqs.map(([k,l])=>`<button type="button" class="chip${cfg.freq===k?' on':''}" data-a="auto-bak-freq" data-v="${k}" style="min-height:30px;padding:3px 10px;font-size:12px">${l}</button>`).join('')}
            </div>
          </div>
          <div class="ab-row">
            <span class="ab-lbl">Auto-delete after</span>
            <div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
              <div class="project-strip" role="group" aria-label="Retention days" style="width:fit-content">
                ${dayPresets.map(d=>`<button type="button" class="chip${cfg.keepDays===d?' on':''}" data-a="auto-bak-days" data-v="${d}" style="min-height:30px;padding:3px 10px;font-size:12px">${d}d</button>`).join('')}
              </div>
              <div class="row" style="gap:4px;align-items:center;flex-wrap:nowrap">
                <input type="number" id="ab-keep-in" min="1" max="365" inputmode="numeric" value="${cfg.keepDays}" aria-label="Custom retention days" style="width:68px;min-height:30px;padding:3px 8px;border-radius:9px;border:1px solid var(--line);background:var(--zone);color:var(--ink);font-size:12.5px">
                <span class="mut" style="font-size:12px">days</span>
              </div>
            </div>
          </div>
        </div>
        ${snaps.length?`<details class="ab-det"><summary>Snapshots (${snaps.length})</summary><div style="display:grid;gap:7px;margin-top:9px;max-height:240px;overflow-y:auto">${snaps.map(s=>{const dt=new Date(s.at).toLocaleString([],{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});return `<div class="ab-snap"><div style="min-width:0"><b style="font-size:13px">${esc(dt)}</b>${String(s.ymd).startsWith(tod)?' <span class="tag" style="font-size:10.5px;margin-left:4px">Today</span>':''}</div><div class="row" style="gap:6px;flex:none"><button type="button" class="chip" data-a="auto-bak-dl" data-v="${esc(s.ymd)}" style="min-height:28px;padding:2px 10px;font-size:11.5px">Download</button><button type="button" class="btn alt" data-a="auto-bak-rest" data-v="${esc(s.ymd)}" style="min-height:28px;padding:2px 10px;font-size:11.5px">Restore</button><button type="button" class="btn alt nt-ic" style="color:var(--no);width:28px!important;height:28px!important;min-width:28px!important;min-height:28px!important" data-a="auto-bak-del" data-v="${esc(s.ymd)}" title="Delete snapshot" aria-label="Delete snapshot">${ic('trash')}</button></div></div>`}).join('')}</div></details>`:'<p class="mut" style="margin:4px 0 0;font-size:12.5px">No snapshots saved yet.</p>'}
        ${SETMSG?`<p class="mut" id="setmsg" style="margin:8px 0 0;font-size:12.5px">${esc(SETMSG)}</p>`:''}
      </section>`;}
  if(!(window.claude&&window.claude.use))g.account+=`<div class="gap"></div><section class="zone privacy-settings"><div><h3>Privacy</h3><p class="mut">How LockInLah handles your data.</p></div><div class="row" style="gap:8px"><button type="button" class="chip${AGREE.usage()?' on':''}" data-a="usage-choice" aria-pressed="${AGREE.usage()}">Usage counts: ${AGREE.usage()?'on':'off'}</button><button type="button" class="chip" data-a="rules-open" aria-haspopup="dialog">Rules</button><button type="button" class="chip" data-a="privacy-policy" aria-haspopup="dialog">Privacy Policy</button></div></section>`;
  if(window.claude&&SAMPLE&&!SAMPLE.gemini)g.ai+=`<div class="gap"></div><section class="zone"><h3 style="margin-bottom:6px">AI</h3><p class="mut" style="margin:0">On claude.ai the AI features use Claude, so no key is needed.</p></section>`;
  g.ai+=chatHist; /* the old Quiz tab only held chat history, so it now lives in AI */
  // "Sync Notes to MY_NOTES.md" now lives in Settings → Features as a card (see featCards()).
  if(!FEAT.ai)g.ai='';
  const tabs=[['look','Look','palette'],['features','Features','zap'],['ai','AI','bot'],['connections','Connections','link'],['account','Account','user']].filter(([k])=>g[k]);
  if(SETTAB==='notifications')SETTAB='features';
  if(!g[SETTAB])SETTAB=SETTAB==='study'?(g.ai?'ai':'look'):'look';
  app.innerHTML=`<div class="dashboard-head"><div class="row" style="align-items:center;gap:12px;flex-wrap:nowrap"><button class="backbtn" data-a="profile" title="Back to Profile" aria-label="Back to Profile"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>⚙️ Settings</h2></div></div><div class="chips set-tabs settings-tabs" role="tablist" aria-label="Settings sections">${tabs.map(([k,t,i])=>`<button class="chip ${k===SETTAB?'on':''}" role="tab" aria-selected="${k===SETTAB}" data-settab="${k}">${ic(i)}<span>${t}</span></button>`).join('')}</div>`+g[SETTAB];
  const watchPrompt=app.querySelector('#swf-prompt-mode');
  if(watchPrompt)watchPrompt.onchange=()=>{
    ls.set(SWF_PROMPT_KEY,watchPrompt.value);
    ls.del(SWF_WARN_UNTIL_KEY);
  };
  const hosted=app.querySelector('#aw-downloader-settings');
  if(hosted)awBindHostedSettings(hosted);
  const connection=app.querySelector('#ggg-connection-settings');
  if(connection)void window.initMediaAnalytics?.(true)?.mountConnection(connection, app.querySelector('#ggg-connection-card'), connected=>
    connectionServiceCard('search','Web Search','Site discovery',
      'Uses your Serper connection to find sites in Analytics.','https://google.serper.dev/search','',connected));
}
