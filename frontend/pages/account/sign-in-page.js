/* The website requires Firebase sign-in. The Claude artifact uses its own account. */
const GATE=!!FIREBASE&&!(window.claude&&window.claude.use)&&!(location.hostname==='localhost'&&/nogate/.test(location.search));
let ENTERED=false;
/* the guest games on the sign-in page, only the ones guests may open */
function gateTiles(){
  const ok=k=>window.hasPerm?.(k)!==false;
  return [
    ok('animequiz')&&`<button type="button" class="auth-game-tile" data-a="anime-play"><span class="ag-ic ag-pink" aria-hidden="true">${ic('tv')}</span><span class="ag-txt"><b>Anime Quiz</b><span>Scenes &amp; OPs</span></span></button>`,
    ok('ksing')&&`<button type="button" class="auth-game-tile" data-a="arc-karaoke"><span class="ag-ic ag-gold" aria-hidden="true">${ic('music')}</span><span class="ag-txt"><b>K Sing</b><span>Lyrics &amp; Rhythm</span></span></button>`,
    ok('chess')&&`<button type="button" class="auth-game-tile" data-a="chess"><span class="ag-ic ag-indigo" aria-hidden="true">${ic('chess')}</span><span class="ag-txt"><b>Chess</b><span>Solo or 2P</span></span></button>`,
    ok('puzzles')&&`<button type="button" class="auth-game-tile" data-a="arc-${arcPuzLast()}"><span class="ag-ic ag-teal" aria-hidden="true">${ic('puzzle')}</span><span class="ag-txt"><b>Puzzles</b><span>Sudoku &amp; Mines</span></span></button>`
  ].filter(Boolean).join('');
}
function gate(){
  if(PENDING_VIEW&&tkViewOpen())return;
  if(GUEST&&CH?.online){VIEW='chess';return chessPage()}
  if(GUEST&&window.tcgInMatch?.()){VIEW='tcg';return window.tcgPage()}
  if((PENDING_CHESS||PENDING_TCG)&&!AUTH_SCREEN.user)return chGuestPage();
  if(PENDING_JOIN&&!AUTH_SCREEN.user){pauseMusic();applyTheme();takePendingJoin();return}
  if(liveGame?.joinOnly&&VIEW==='live')return;
  if(GUEST){pauseMusic();applyTheme();if(liveGame&&VIEW==='live')return drawLiveGame();}
  VIEW='gate';document.title=APP_TITLE;applyTheme();
  const needUsername=AUTH_SCREEN.mode==='register'&&!!AUTH_SCREEN.user;
  const googleName=firstName(AUTH_SCREEN.user?.displayName).slice(0,40)||'Player';
  const action=AUTH_SCREEN.checking?''
    :AUTH_SCREEN.retry?'<button type="button" class="btn" data-a="auth-retry">Retry sign-in check</button> <button type="button" class="chip" data-a="syncin-switch">Choose another account</button>'
    :needUsername?`<form id="app-registration">
      <div class="field"><label for="auth-username">Username (optional)</label>
        <input id="auth-username" name="username" maxlength="40" autocomplete="nickname" placeholder="${esc(googleName)}" aria-describedby="auth-username-hint">
        <span class="mut" id="auth-username-hint">Leave blank to use ${esc(googleName)}.</span></div>
      <div class="auth-form-actions"><button class="btn" type="submit" ${AUTH_SCREEN.saving?'disabled':''}>Continue</button><button class="chip" type="button" data-a="syncin-switch">Choose another Google account</button></div>
    </form>`:`${agreeBoxes()}<button type="button" class="btn" data-a="syncin" ${SY.loading?'disabled':''}>${SY.loading?'Loading…':'Continue with Google'}</button><button type="button" class="agree-link agree-young" data-a="agree-young">I’m under 13</button>`;
  app.innerHTML=`<div class="auth-layout">
    <section class="zone auth-card" aria-labelledby="auth-title">
      <div class="auth-body">
        <p class="auth-brand"><img src="./icons/icon-64.png" alt="" width="28" height="28">LockInLah</p>
        <h2 id="auth-title">${needUsername?'Choose your username':'Sign in to LockInLah'}</h2>
        <p class="mut auth-copy">${needUsername?`Signed in as <b>${esc(AUTH_SCREEN.user?.email||'Google account')}</b>. Pick a display name to finish setting up.`:'Sign in or create an account with Google.'}</p>
        <div class="auth-actions">${action}</div>
        <p class="mut" id="syncst" role="status">${esc(SY.status)}</p>
      </div>
      <footer class="auth-footer"><button type="button" class="auth-help-btn" data-a="help-open"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>Help</button>${appInstallButton()}</footer>
    </section>
    <section class="zone auth-games" aria-labelledby="auth-games-title">
      <div class="auth-games-top">
        <span class="auth-games-icon" aria-hidden="true">${ic('gamepad')}</span>
        <div><h3 id="auth-games-title">Play without an account</h3><p class="mut auth-copy">Pick a game below, or press Play as guest to see them all.</p></div>
      </div>
      <div class="auth-game-grid" aria-label="Guest games">${gateTiles()}</div>
      <button type="button" class="btn alt" data-a="games">Play as guest</button>
    </section>
  </div>`;
}
/* remember for this tab that the visitor chose to play as a guest, so a reload keeps them in Games */
document.addEventListener('click',e=>{if(VIEW!=='gate')return;if(e.target.closest?.('.auth-games [data-a]'))sessionStorage.setItem('rq-guest','1');else if(e.target.closest?.('[data-a="syncin"]'))sessionStorage.removeItem('rq-guest')},true);
