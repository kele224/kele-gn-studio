/* # Kele-GN # — Service Worker KG Coran (hors ligne d'abord) */
const CACHE_NAME = 'kg-coran-shell-v1';
const DATA_CACHE = 'kg-coran-api-v1';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== DATA_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = req.url;
  const isApiOrAudio =
    url.includes('api.alquran.cloud') ||
    url.includes('hadeethenc.com') ||
    url.includes('api.aladhan.com') ||
    url.includes('everyayah.com') ||
    url.includes('cdn.islamic.network');

  if (isApiOrAudio) {
    event.respondWith(
      caches.open(DATA_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        try {
          const network = await fetch(req);
          if (network && network.ok) {
            cache.put(req, network.clone()).catch(() => {});
          }
          return network;
        } catch {
          return cached || new Response('', { status: 503, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).catch(() => caches.match('./index.html'));
    })
  );
});