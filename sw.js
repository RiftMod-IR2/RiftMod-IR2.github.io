// Service Worker for UstaCar Web Push (VAPID) + fast offline cache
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

// ---- Game files cache ----
// HTML pages: always network-first so new versions arrive.
// Static files (js/css/images/audio): cache-first, refreshed in background.
const USTACAR_CACHE = 'ustacar-files-v3';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k === 'ustacar-files-v1' || k === 'ustacar-files-v2').map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function putInCache(req, res) {
  if (res && res.ok) {
    const copy = res.clone();
    caches.open(USTACAR_CACHE).then((cache) => cache.put(req, copy));
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  const isHtml =
    req.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.json');

  if (isHtml) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => putInCache(req, res))
        .catch(() =>
          caches.open(USTACAR_CACHE).then((cache) => cache.match(req, { ignoreSearch: true }))
        )
    );
    return;
  }

  event.respondWith(
    caches.open(USTACAR_CACHE).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((cached) => {
        const network = fetch(req)
          .then((res) => putInCache(req, res))
          .catch(() => cached);
        return cached || network;
      })
    )
  );
});
