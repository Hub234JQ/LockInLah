const CACHE = 'revision-quiz-app-shell-v666';
const app = self.registration.scope;
const index = new URL('./', app).href;
const privacy = new URL('privacy.html', app).href;
const sdk = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(
  file => 'https://www.gstatic.com/firebasejs/11.0.2/' + file
);
<<<<<<< Updated upstream
const files = ['manifest.webmanifest', 'frontend/css/privacy.css', 'frontend/js/karaoke-romaji.js?v=4', 'frontend/js/phone-audio-relay.js?v=5', 'frontend/js/phone-audio-capture.js?v=1', 'frontend/js/compilation-export-worker.js?v=8', 'frontend/js/watch-scene-scanner.js?v=1', 'frontend/js/watch-scene-worker.js?v=1', 'frontend/js/media-directory-workbook.js', 'frontend/js/private-manga.js?v=8', 'frontend/js/sg-mrt-classic.js?v=4', 'frontend/js/sg-mrt.js?v=19', 'frontend/js/guitar-chords.js?v=7', 'frontend/js/chess-3d-view.js?v=7', 'frontend/js/lang-learn.js?v=9', 'frontend/js/tcg-rules.js?v=4', 'frontend/js/tcg-battle.js?v=8', 'frontend/js/poke-tcg.js?v=35', 'frontend/js/analytics-media.js?v=29', 'frontend/js/ai-diagnostics.js?v=1', 'frontend/js/ksing-analyzer.js?v=50', 'frontend/js/ideas.js?v=8', 'frontend/js/hacker-checks.js?v=3', 'frontend/js/sg-news.js?v=4', 'frontend/js/gmail-reader.js?v=1', 'frontend/js/daily-read.js?v=10', 'frontend/js/dance.js?v=5', 'frontend/js/courts.js?v=3', 'frontend/js/weather.js?v=12','frontend/js/board-games.js?v=5', 'frontend/js/table-games.js?v=2', 'frontend/js/sport-games.js?v=2', 'frontend/js/cooking.js?v=2', 'frontend/js/ice-breaker.js?v=3', 'frontend/js/piano.js?v=1', 'frontend/js/learn-new.js?v=1', 'frontend/js/anime-list.js?v=3', 'frontend/js/video-analyzer.js?v=20', 'frontend/js/video-fit-worker.js?v=1', 'frontend/js/video-shrink.js?v=3', 'frontend/js/video-shrink-worker.js?v=2', 'frontend/js/study-helpers.js?v=6', 'frontend/js/office-view.js?v=1', 'frontend/js/daily-quiz.js?v=8', 'frontend/js/guide.js?v=4', 'frontend/js/site-debug.js?v=12', 'icons/badge-96.png', 'icons/icon-64.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192.png?v=lockinlah', 'icons/icon-512.png?v=lockinlah', 'icons/lockinlah-maskable.png', 'icons/lockinlah.ico', 'frontend/js/storage-analyzer.js?v=15', 'frontend/js/cam-kit.js?v=8', 'frontend/js/anime-jutsu.js?v=7', 'frontend/js/jutsu-sound.js?v=2', 'frontend/js/anime-face.js?v=7', 'frontend/js/photo-booth.js?v=5', 'frontend/js/fog-mirror.js?v=6', 'frontend/js/admin-permissions.js?v=20', 'frontend/js/ai-server.js?v=10', 'frontend/js/ai-facts.js?v=6', 'frontend/js/revi-live.js?v=17', 'frontend/js/revi-actions.js?v=3', 'frontend/js/revi-session.js?v=22', 'frontend/js/revi-models.js?v=4', 'frontend/js/revi-anime.js?v=8', 'frontend/js/revi-art.js?v=8', 'frontend/js/revi-memory.js?v=4', 'frontend/js/revi-plan.js?v=2', 'frontend/js/revi-routines.js?v=1', 'frontend/js/revi-companion.js?v=2', 'frontend/js/revi-files.js?v=7', 'frontend/js/revi-office.js?v=1', 'frontend/js/revi-edit.js?v=1', 'frontend/libraries/pdf-lib/pdf-lib.min.js?v=1', 'frontend/js/revi-vox.js?v=13', 'frontend/js/revi-english-worker.js?v=2', 'frontend/js/revi-vrm.js?v=21', 'frontend/js/noema.js?v=102', 'frontend/js/revi-search.js?v=8', 'frontend/js/revi-answers.js?v=16'];
=======
const files = ['manifest.webmanifest', 'frontend/css/privacy.css', 'frontend/js/karaoke-romaji.js?v=4', 'frontend/js/phone-audio-relay.js?v=5', 'frontend/js/phone-audio-capture.js?v=1', 'frontend/js/compilation-export-worker.js?v=8', 'frontend/js/watch-scene-scanner.js?v=1', 'frontend/js/watch-scene-worker.js?v=1', 'frontend/js/media-directory-workbook.js', 'frontend/js/private-manga.js?v=8', 'frontend/js/sg-mrt-classic.js?v=5', 'frontend/js/sg-mrt.js?v=19', 'frontend/js/guitar-chords.js?v=7', 'frontend/js/chess-3d-view.js?v=7', 'frontend/js/lang-learn.js?v=9', 'frontend/js/tcg-rules.js?v=4', 'frontend/js/tcg-battle.js?v=8', 'frontend/js/poke-tcg.js?v=35', 'frontend/js/analytics-media.js?v=29', 'frontend/js/ai-diagnostics.js?v=1', 'frontend/js/ksing-analyzer.js?v=50', 'frontend/js/ideas.js?v=8', 'frontend/js/hacker-checks.js?v=3', 'frontend/js/sg-news.js?v=4', 'frontend/js/gmail-reader.js?v=1', 'frontend/js/daily-read.js?v=10', 'frontend/js/dance.js?v=5', 'frontend/js/courts.js?v=3', 'frontend/js/weather.js?v=12','frontend/js/board-games.js?v=5', 'frontend/js/table-games.js?v=2', 'frontend/js/sport-games.js?v=2', 'frontend/js/cooking.js?v=2', 'frontend/js/ice-breaker.js?v=3', 'frontend/js/piano.js?v=1', 'frontend/js/learn-new.js?v=1', 'frontend/js/anime-list.js?v=3', 'frontend/js/video-analyzer.js?v=20', 'frontend/js/video-fit-worker.js?v=1', 'frontend/js/video-shrink.js?v=3', 'frontend/js/video-shrink-worker.js?v=2', 'frontend/js/study-helpers.js?v=6', 'frontend/js/office-view.js?v=1', 'frontend/js/daily-quiz.js?v=8', 'frontend/js/guide.js?v=4', 'frontend/js/site-debug.js?v=12', 'icons/badge-96.png', 'icons/icon-64.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192.png?v=lockinlah', 'icons/icon-512.png?v=lockinlah', 'icons/lockinlah-maskable.png', 'icons/lockinlah.ico', 'frontend/js/storage-analyzer.js?v=15', 'frontend/js/cam-kit.js?v=8', 'frontend/js/anime-jutsu.js?v=7', 'frontend/js/jutsu-sound.js?v=2', 'frontend/js/anime-face.js?v=7', 'frontend/js/photo-booth.js?v=5', 'frontend/js/fog-mirror.js?v=6', 'frontend/js/admin-permissions.js?v=20', 'frontend/js/ai-server.js?v=10', 'frontend/js/ai-facts.js?v=6', 'frontend/js/revi-live.js?v=17', 'frontend/js/revi-actions.js?v=3', 'frontend/js/revi-session.js?v=21', 'frontend/js/revi-models.js?v=4', 'frontend/js/revi-anime.js?v=8', 'frontend/js/revi-art.js?v=8', 'frontend/js/revi-memory.js?v=3', 'frontend/js/revi-plan.js?v=2', 'frontend/js/revi-routines.js?v=1', 'frontend/js/revi-companion.js?v=2', 'frontend/js/revi-files.js?v=7', 'frontend/js/revi-office.js?v=1', 'frontend/js/revi-edit.js?v=1', 'frontend/libraries/pdf-lib/pdf-lib.min.js?v=1', 'frontend/js/revi-vox.js?v=13', 'frontend/js/revi-english-worker.js?v=2', 'frontend/js/revi-vrm.js?v=21', 'frontend/js/noema.js?v=100', 'frontend/js/revi-search.js?v=8', 'frontend/js/revi-answers.js?v=16'];
>>>>>>> Stashed changes
const MOVED = [['js/', 'frontend/js/'], ['scenes/', 'assets/scenes/'], ['vendor/', 'frontend/libraries/']];
const assets = new Set(files.map(path => new URL(path, app).href).concat(sdk));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([index, privacy]);
    // Download now only what the first page needs. Other pages are saved the first time they open,
    // or copied from the last version when that same file was already saved (same ?v=, same file).
    const page = await (await cache.match(index))?.text() || '';
    const start = new Set([...page.matchAll(/<script src="\.\/(frontend\/js\/[^"]+)"/g)].map(m => m[1]));
    const now = [], later = [];
    for (const path of files) (path.startsWith('frontend/js/') && !start.has(path) ? later : now).push(new URL(path, app).href);
    await cache.addAll(now);
    await Promise.allSettled(later.map(async url => { const old = await caches.match(url); if (old) await cache.put(url, old); }));
    await Promise.allSettled(sdk.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('revision-quiz-app-shell-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

function watchRange(header,size){
  if(!header)return [0,size-1];
  const range=/^bytes=([0-9]*)-([0-9]*)$/.exec(header);
  if(!range||(!range[1]&&!range[2]))return null;
  const start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
  const end=range[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1;
  return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&end<size?[start,end]:null;
}

async function watchStream(event,viewer,file){
  const client=event.clientId&&await self.clients.get(event.clientId);
  if(!client)return new Response(null,{status:410});
  const channel=new MessageChannel(),port=channel.port1;
  let stopReceive;
  function receive(send){
    return new Promise((resolve,reject)=>{
      const end=()=>{clearTimeout(timer);stopReceive=null};
      const timer=setTimeout(()=>{end();reject(new Error('Video request timed out.'))},14000);
      stopReceive=()=>{end();reject(new Error('Video request cancelled.'))};
      port.onmessage=event=>{
        end();
        if(event.data?.error)reject(new Error('Video unavailable.'));
        else resolve(event.data);
      };
      send();
    });
  }
  let info;
  try{
    info=await receive(()=>client.postMessage({type:'watch-live-file',viewer,file},[channel.port2]));
    if(!['video/mp4','video/webm'].includes(info.type)||!Number.isSafeInteger(info.size)||info.size<=0)throw new Error();
  }catch{port.close();return new Response(null,{status:503})}
  const rangeHeader=event.request.headers.get('range'),range=watchRange(rangeHeader,info.size);
  if(!range){
    port.close();
    return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+info.size}});
  }
  const [start,end]=range;
  const headers={'Content-Type':info.type,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes','Cache-Control':'no-store'};
  if(rangeHeader)headers['Content-Range']=`bytes ${start}-${end}/${info.size}`;
  if(event.request.method==='HEAD'){
    port.close();
    return new Response(null,{status:rangeHeader?206:200,headers});
  }
  const blockSize=info.maxRead===128*1024?info.maxRead:32*1024;
  let position=start,cancelled=false;
  const body=new ReadableStream({
    async pull(controller){
      const length=Math.min(blockSize,end-position+1);
      try{
        const result=await receive(()=>port.postMessage({offset:position,length}));
        if(cancelled)return;
        if(result.bytes?.byteLength!==length)throw new Error('Incomplete video chunk.');
        controller.enqueue(new Uint8Array(result.bytes));
        position+=length;
        if(position>end){port.close();controller.close()}
      }catch(error){port.close();if(!cancelled)controller.error(error)}
    },
    cancel(){cancelled=true;port.postMessage({cancel:true});port.close();stopReceive?.()}
  },{highWaterMark:2});
  return new Response(body,{status:rangeHeader?206:200,headers});
}

const watchDownloads = new Map();
const downloadRoot = new URL('watch-download/', app).href;

function registerWatchDownload(event) {
  const {id, url, filename} = event.data;
  if (!event.source?.url?.startsWith(app) || !/^[a-f0-9-]{36}$/.test(id)) return false;
  let media;
  try { media = new URL(url); } catch { return false; }
  const cloud = media.origin === 'https://www.hentaicloud.com' && /^\/media\/.+\.mp4$/i.test(media.pathname);
  const eporner = media.protocol === 'https:' && !media.port &&
    (media.hostname === 'eporner.com' || media.hostname.endsWith('.eporner.com')) && /\.mp4$/i.test(media.pathname);
  if ((!cloud && !eporner) || media.username || media.password) return false;
  const name = typeof filename === 'string' ? filename.replace(/[\u0000-\u001f\u007f/\\]/g, '_').slice(0, 120) : '';
  const now = Date.now();
  for (const [key, value] of watchDownloads) if (value.expires <= now) watchDownloads.delete(key);
  if (watchDownloads.size >= 20) return false;
  watchDownloads.set(id, {url: media.href, filename: name || 'video.mp4', expires: now + 120000});
  return true;
}

async function streamWatchDownload(request, id) {
  const entry = watchDownloads.get(id);
  if (!entry || entry.expires <= Date.now()) return new Response('Download link expired.', {status: 410});
  watchDownloads.delete(id);
  try {
    const source = await fetch(entry.url, {
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store', signal: request.signal
    });
    if (!source.ok || !source.body || !/^video\/mp4\b/i.test(source.headers.get('content-type') || '')) {
      await source.body?.cancel();
      return new Response('The video was unavailable.', {status: 502});
    }
    const name = encodeURIComponent(entry.filename).replace(/['()*]/g, value=>'%'+value.charCodeAt(0).toString(16));
    const headers = new Headers({
      'Content-Type': 'video/mp4',
      'Content-Disposition': "attachment; filename=video.mp4; filename*=UTF-8''" + name,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    const size = source.headers.get('content-length');
    if (size && !source.headers.get('content-encoding')) headers.set('Content-Length', size);
    return new Response(source.body, {headers});
  } catch { return new Response('The video was unavailable.', {status: 502}); }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const path = url.origin + url.pathname;
  if (request.method === 'GET' && path.startsWith(downloadRoot)) {
    event.respondWith(streamWatchDownload(request, path.slice(downloadRoot.length)));
    return;
  }
  // The folders were renamed on 25 Dec 2026. A page that was already open, or saved data, may still ask for the old address.
  const moved = MOVED.find(([from]) => path.startsWith(app + from));
  if (request.method === 'GET' && request.mode !== 'navigate' && moved) {
    event.respondWith(fetch(new URL(moved[1] + path.slice(app.length + moved[0].length) + url.search, app).href));
    return;
  }
  const streamRoot = new URL('watch-stream/', app).href;
  if ((request.method === 'GET' || request.method === 'HEAD') && path.startsWith(streamRoot)) {
    const match=/^([0-9a-f]{32})\/([0-9]{1,3})$/.exec(path.slice(streamRoot.length));
    event.respondWith(match?watchStream(event,match[1],Number(match[2])):Promise.resolve(new Response(null,{status:404})));
    return;
  }
  if (request.method !== 'GET') return;
  if (path === privacy || (request.mode === 'navigate' && (path === index || path === new URL('index.html', app).href))) {
    const key = path === privacy ? privacy : index;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(key);
      const latest = (async () => {
        // no-cache: always ask the server, so an update is never hidden by the browser's HTTP cache
        const response = await fetch(new Request(request, { cache: 'no-cache' }));
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return saved || response;
        const stored = cache.put(key, response.clone()).catch(() => {});
        // With a saved copy to fall back on, wait for the whole page so a stalled download cannot leave it half loaded.
        if (saved) await stored;
        return response;
      })().catch(() => saved || Response.error());
      // Opened from the Update button (?upd=): wait for the new page, never show the old saved copy
      if (!saved || url.searchParams.has('upd')) return latest;
      event.waitUntil(latest);
      // Slow or stalled network: open the saved copy. The page then finds the new version by itself.
      return Promise.race([latest, new Promise(resolve => setTimeout(() => resolve(saved), 350))]);
    })());
  } else if (assets.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone()).catch(() => {});
      return response;
    })());
  }
});

let reminderQueue=Promise.resolve();
function showReminder(payload){
  const task=reminderQueue.then(async()=>{
    const tag=payload.tag||'';
    const cache=tag.startsWith('rem-')?await caches.open('lockinlah-reminder-history').catch(()=>null):null;
    const historyUrl=new URL('./notification-history',app).href;
    const now=Date.now();
    const stored=cache?await cache.match(historyUrl):null;
    const seen=stored?await stored.json().catch(()=>({})):{};
    if(cache&&seen[tag]>now-14*86400000)return;
    await self.registration.showNotification(payload.title || 'LockInLah', {
      body: payload.body || '',
      icon: new URL('icons/icon-192.png', app).href,
      badge: new URL('icons/badge-96.png', app).href,
      tag: payload.tag || 'lockinlah-push',
      renotify: false,
      vibrate: [160, 80, 160],
      data: { open: payload.open || 'notifs' },
    });
    if(cache){
      seen[tag]=now;
      const recent=Object.fromEntries(Object.entries(seen).filter(([,at])=>at>now-14*86400000));
      await cache.put(historyUrl,new Response(JSON.stringify(recent))).catch(()=>{});
    }
  });
  reminderQueue=task.catch(()=>{});
  return task;
}
self.addEventListener('message',event=>{
  if(event.data?.type==='watch-download'&&event.ports[0]){
    event.ports[0].postMessage(registerWatchDownload(event));
    return;
  }
  if(event.data?.type==='watch-live-ready'&&event.ports[0]){event.ports[0].postMessage(true);return}
  if(event.data?.type!=='show-reminder'||!event.ports[0])return;
  event.waitUntil(showReminder(event.data).then(()=>event.ports[0].postMessage(true),()=>event.ports[0].postMessage(false)));
});

self.addEventListener('push', event => {
  let payload = { title: 'LockInLah · Reminder', body: 'You have an upcoming reminder.', tag: 'lockinlah-push', open: 'notifs' };
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') payload = { ...payload, ...parsed };
    }
  } catch {
    try { if (event.data) payload.body = event.data.text(); } catch {}
  }
  event.waitUntil(showReminder(payload));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = { notifs: 'open-notifs', 'daily-quiz': 'open-daily-quiz' }[event.notification?.data?.open] || 'open-timeline';
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const current = windows.find(client => client.url.startsWith(app));
    if (current) {
      await current.focus();
      current.postMessage(target);
    } else await self.clients.openWindow(index + ({ 'open-notifs': '#notifs', 'open-daily-quiz': '#daily-quiz' }[target] || '#ov-tl'));
  })());
});
