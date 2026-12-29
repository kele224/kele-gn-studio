/* Kg-Arabe — Service Worker Hors-ligne — # Kele-GN # */
const CACHE_NAME = "kg-arabe-v1";
const ASSETS = ["./","./index.html","./shared.css","./quran-core.js","./app.js","./manifest.json","./icon.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const u = e.request.url || "";
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    if (r && r.ok && u.startsWith(self.location.origin)) { const cp = r.clone(); caches.open(CACHE_NAME).then((c) => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match("./index.html"))));
});
