const CACHE = 'revision-quiz-app-shell-v17';
const app = self.registration.scope;
const index = new URL('./', app).href;
const privacy = new URL('privacy.html', app).href;
const sdk = ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(
  file => 'https://www.gstatic.com/firebasejs/11.0.2/' + file
);
const files = ['manifest.webmanifest', 'css/privacy.css', 'js/karaoke-romaji.js', 'js/compilation-export-worker.js?v=full-hd', 'icons/badge-96.png', 'icons/icon-64.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192.png?v=lockinlah', 'icons/icon-512.png?v=lockinlah', 'icons/lockinlah-maskable.png', 'icons/lockinlah.ico'];
const assets = new Set(files.map(path => new URL(path, app).href).concat(sdk));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([index, privacy, ...files.map(path => new URL(path, app).href)]);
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

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const path = url.origin + url.pathname;
  if (path === privacy || (request.mode === 'navigate' && (path === index || path === new URL('index.html', app).href))) {
    const key = path === privacy ? privacy : index;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        // no-cache: always ask the server, so an update is never hidden by the browser's HTTP cache
        const response = await fetch(new Request(request, { cache: 'no-cache' }));
        if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
          await cache.put(key, response.clone()).catch(() => {});
          return response;
        }
        return await cache.match(key) || response;
      } catch {
        return await cache.match(key) || Response.error();
      }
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
  event.waitUntil(
    self.registration.showNotification(payload.title || 'LockInLah', {
      body: payload.body || '',
      icon: new URL('icons/icon-192.png', app).href,
      badge: new URL('icons/badge-96.png', app).href,
      tag: payload.tag || 'lockinlah-push',
      renotify: true,
      vibrate: [160, 80, 160],
      data: { open: payload.open || 'notifs' },
    })
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = event.notification?.data?.open === 'notifs' ? 'open-notifs' : 'open-timeline';
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const current = windows.find(client => client.url.startsWith(app));
    if (current) {
      await current.focus();
      current.postMessage(target);
    } else await self.clients.openWindow(index + (target === 'open-notifs' ? '#notifs' : '#ov-tl'));
  })());
});
