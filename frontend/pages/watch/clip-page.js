function restrictedAnimePage(bonus=VIEW==='bonus-quiz'){
  if(bonus)return smartWatchPage();
  if(!canOpenUnlimitedQuiz()){guessAction('guess-mode',{dataset:{v:'scene'}});return}
  stopBonusClip();
  VIEW='restricted-anime';
  const picker=app.querySelector('.uq-cover-picker');
  if(picker)unlimitedCover.open=picker.open;
  const {run,pending,error}=restrictedAnime,r=run?.rounds[run.index],finished=run&&run.index===run.rounds.length;
  const gallery=app.querySelector('.uq-cover-gallery');
  if(run&&gallery)run.coverGalleryOpen=gallery.open;
  const cancel='<button class="chip" data-a="restricted-anime-cancel">Cancel quiz</button>';
  let body;
  if(finished){const pct=Math.round(run.score/run.rounds.length*100);
    body=`<div class="uq-result"><p class="mut" style="margin:0">Your score</p><p class="big">${run.score} / ${run.rounds.length}</p><p class="mut" role="status">${pct===100?'Perfect run! 🎉':pct>=70?'Great job!':pct>=40?'Not bad. Play again to beat it.':'Tough one. Try again or pick another genre.'}</p>
      <div class="row"><button class="btn" data-a="restricted-anime-start" data-v="${run.fromUrl?1:0}">Play again</button><button class="btn alt" data-a="restricted-anime-setup">Pick another genre</button></div></div>`}
  else if(r)body=`<div class="uq-top"><span class="mut">Question ${run.index+1} of ${run.rounds.length}</span><span class="tag">Score ${run.score}</span>${cancel}</div>
    <div class="uq-bar" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="${run.rounds.length}" aria-valuenow="${run.index}"><i style="width:${Math.round(run.index/run.rounds.length*100)}%"></i></div>
    <p class="uq-ask">Which anime is this?</p><div class="uq-clue" aria-label="Clue">${r.clue.split(' · ').map(x=>`<span>${esc(x)}</span>`).join('')}</div>
    ${r.media?.cover?`<img class="uq-cover" src="${esc(r.media.cover)}" alt="Anime cover clue" referrerpolicy="no-referrer">`:''}
    ${r.media?.trailer?`<div class="uq-trailer"><button class="chip" data-a="restricted-anime-trailer">Show trailer</button></div>`:''}
    ${r.initials.length?`<div class="row" style="align-items:center;margin-top:12px"><button class="chip" data-a="restricted-anime-hint">${window.speechSynthesis&&window.SpeechSynthesisUtterance?'Hear title initials':'Show title initials'}</button>
      ${r.hintShown?`<span class="mut" role="status">Title initials: ${esc(r.initials.join(' · '))}</span>`:''}</div>`:''}
    ${run.picked===null?`<form id="uq-title-form" class="uq-link-row uq-title-form">
      <div class="uq-title-input"><label class="field">Anime title<input id="uq-answer" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="uq-title-options" maxlength="160" autocomplete="off" required value="${esc(run.typed||'')}"></label>
      <ul id="uq-title-options" class="uq-title-options" role="listbox" aria-label="Matching anime titles" hidden></ul></div>
      <button class="btn" type="submit">Check answer</button></form>`:
      `<p role="status">${run.picked?'Correct!':'Answer: '+esc(r.title)}</p><button class="btn" data-a="restricted-anime-next">${run.index===run.rounds.length-1?'See results':'Next'}</button>`}`;
  else if(pending)body=`<div class="row" style="justify-content:space-between;align-items:center"><p class="mut" role="status">Loading quiz…</p>${cancel}</div>`;
  else body=`<h3 id="unlimited-quiz-title" tabindex="-1">Generate quiz</h3><p class="mut uq-intro">Type the anime title from its type, year and episode count. Matching anime titles appear as you type. Some rounds also show a cover or trailer.</p>
    <p class="lbl">Pick a genre</p><div class="uq-genres">${UQ_GENRES.map(([id,name])=>`<button class="chip" data-a="restricted-anime-genre" data-v="${id}">${name}</button>`).join('')}</div>
    <form id="restricted-anime-source" class="aq-source">
      <div class="uq-link-row"><label class="field">Or paste a link<input id="restricted-anime-url" type="url" inputmode="url" required maxlength="2048" autocomplete="off" placeholder="https://myanimelist.net/anime/genre/1/Action" value="${esc(restrictedAnime.sourceUrl)}"></label>
      <button class="btn" type="submit">Play</button></div>
      <p class="mut" style="font-size:13px;margin:8px 0 0">A MyAnimeList genre page, a public catalog API, or a page with title data.</p>
    </form>${unlimitedCoverPicker()}`;
  app.innerHTML=`<div class="dashboard-head"><h2>Anime quiz</h2></div>${webTabs('restricted')}<section class="zone">${body}<p class="mut" role="status">${esc(error)}</p></section>`;
  if(run)mountAnimeTitleInput(run);
  unlimitedCoverFeedback();
}
function mountBonusLibrary(){
  const panel=app.querySelector('#bonus-library'),owner=bonusLibraryOwner();
  if(!panel||!owner)return;
  refreshBonusFolderPanel(panel,owner);
}
async function restrictedAnimeAction(action,choice){
  if(!canOpenUnlimitedQuiz())return;
  if(action==='restricted-anime'){openUnlimitedQuiz();window.scrollTo(0,0);return}
  if(action==='restricted-anime-bonus-tab'){
    if(bonusQuizOwner()){openUnlimitedQuiz(true);window.scrollTo(0,0)}
    return;
  }
  const bonus=VIEW==='bonus-quiz';
  if(bonus){
    const run=bonusQuiz.run;
    if(!bonusQuizOwner()||(run&&run.bonusOwner!==bonusQuizOwner()))return smartWatchPage();
    if(action==='restricted-anime-bonus')return startBonusQuiz();
    if(run?.compilation&&action==='restricted-anime-compilation-new')return run.libraryCompilation?awOpenLibraryCompilation(run.libraryCompilation):startBonusQuiz(run.settings);
    if(run?.compilation&&action==='restricted-anime-compilation-save')return saveWatchCompilation(run);
    if(run?.compilation&&action==='restricted-anime-compilation-download')return downloadCompilation(run);
    if(run?.compilation&&action==='restricted-anime-compilation-stream')return watchLiveHost(run.watchSources||run.rounds,{rounds:run.rounds,settings:run.settings,startCompilation:true});
    if(run?.compilation&&action==='restricted-anime-compilation-realtime')return recordCompilation(run);
    if(action==='restricted-anime-compilation-cancel'){bonusExport?.controller?.abort();return}
    if(action==='restricted-anime-cancel'||action==='restricted-anime-setup'){
      const setup=()=>{
        clearRestrictedAnimeRun(bonusQuiz);smartWatchPage();
        document.getElementById('unlimited-quiz-title')?.focus({preventScroll:true});
      };
      if(action==='restricted-anime-setup'&&run){
        const back=run.libraryCompilation?'Back to Library':'Back to setup';
        showModal(back+'?',bonusExport?.controller
          ?'This will close the player and reset your playback position. Your video export will continue in this tab.'
          :'This will close the player and reset your playback position.',
          back,setup,true,undefined,'Keep watching');
      }else setup();
    }
    return;
  }
  if(VIEW!=='restricted-anime')return;
  const run=restrictedAnime.run,r=run?.rounds[run.index];
  if(action==='restricted-anime-trailer'&&r?.media?.trailer){
    const id=r.media.trailer;
    app.querySelector('.uq-trailer').innerHTML=`<iframe src="https://www.youtube.com/embed/${id}" title="Anime trailer clue" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    return;
  }
  if(action==='restricted-anime-hint'&&r?.initials?.length){
    r.hintShown=true;restrictedAnimePage();
    app.querySelector('[data-a="restricted-anime-hint"]')?.focus({preventScroll:true});
    playUnlimitedQuizHint(r.initials);
    return;
  }
  if(action==='restricted-anime-cancel'||action==='restricted-anime-setup'){
    clearRestrictedAnimeRun();restrictedAnimePage();
    document.getElementById('unlimited-quiz-title')?.focus({preventScroll:true});
    return;
  }
  else if(action==='restricted-anime-genre'&&!restrictedAnime.pending){
    if(!UQ_GENRES.some(([id])=>id===choice))return;
    restrictedAnime.sourceUrl='https://myanimelist.net/anime/genre/'+choice;
    return restrictedAnimeAction('restricted-anime-start',1);
  }
  else if(action==='restricted-anime-next'&&r&&run.picked!==null){
    stopUnlimitedQuizHint();run.index++;run.picked=null;run.typed='';
  }else if(action==='restricted-anime-start'&&!restrictedAnime.pending){
    const user=SY.user,fromUrl=choice===1,request=new AbortController();
    Object.assign(restrictedAnime,{pending:request,run:null,error:''});restrictedAnimePage();
    const current=()=>restrictedAnime.pending===request&&SY.user===user&&canOpenUnlimitedQuiz();
    try{
      const {titles,usedActionStarter}=fromUrl?await fetchAnimeCatalog(restrictedAnime.sourceUrl,request.signal)
        :{titles:readAnimeTitles((await SY.fs.getDocFromServer(animeCatalogRef())).data()?.titles)};
      if(!current())return;
      if(!titles.length)throw new Error('No saved catalog is available. Use Play from URL to start a quiz.');
      /* answers you had recently come last, so new titles show up first */
      const recent=new Set(ls.get(UQ_RECENT,[])),picks=[...shuffle(titles.filter(t=>!recent.has(t.title))),...shuffle(titles.filter(t=>recent.has(t.title)))].slice(0,10);
      ls.set(UQ_RECENT,[...new Set([...picks.map(t=>t.title),...recent])].slice(0,80));
      const rounds=picks.map(row=>{
        const initials=row.media?[]:(row.title.match(/[\p{L}\p{N}]+/gu)||[]).map(word=>[...word][0].toUpperCase());
        return {title:row.title,clue:`${row.type} · ${row.year} · ${row.episodes} episode${row.episodes===1?'':'s'}`,media:row.media,initials};
      });
      restrictedAnime.run={rounds,titles:[...new Set(titles.map(row=>row.title))],covers:titles.filter(row=>row.media?.cover),index:0,picked:null,score:0,fromUrl,usedActionStarter};
    }catch(error){if(current())restrictedAnime.error=fromUrl?animeSourceError(error):error.code?'Could not load the saved catalog.':error.message}
    finally{
      if(current()){
        restrictedAnime.pending=null;
        if(VIEW==='restricted-anime')restrictedAnimePage(false);
      }
    }
    return;
  }
  if(VIEW==='restricted-anime'||VIEW==='bonus-quiz')restrictedAnimePage();
}
