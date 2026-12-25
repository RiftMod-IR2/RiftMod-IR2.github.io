// Service Worker for UstaCar Web Push (VAPID)
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let data = { title: 'اوستاکار', body: 'رویداد جدید در بازار خودرو', route: { tab: 'home' } };
  try {
    data = event.data.json();
  } catch {
    data.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      dir: 'rtl',
      lang: 'fa',
      data: data.route,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      if (clientList.length > 0) {
        return clientList[0].focus();
      }
      return self.clients.openWindow('/');
    })
  );
});

// ---- Game files cache: allows incremental updates from the landing page ----
const USTACAR_CACHE = 'ustacar-files-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/preload-manifest.json' || url.pathname === '/sw.js') return;
  if (url.pathname === '/game.html') {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(USTACAR_CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.open(USTACAR_CACHE).then((cache) => cache.match(req)))
    );
    return;
  }
  event.respondWith(
    caches.open(USTACAR_CACHE).then((cache) => cache.match(req).then((cached) => cached || fetch(req)))
  );
});
