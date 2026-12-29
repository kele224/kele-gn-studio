/* Kg-Lecture — Service Worker Hors-ligne — # Kele-GN # */
const CACHE_NAME = "kg-lecture-v1";
const AUDIO_CACHE = "kg-lecture-audio-v1";
const ASSETS = ["./","./index.html","./shared.css","./quran-core.js","./app.js","./manifest.json","./icon.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME && k !== AUDIO_CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const u = e.request.url || "";
  if (/\.(mp3|ogg|wav|m4a)(\?|$)/i.test(u) || u.includes("islamic.network/quran/audio")) {
    e.respondWith(caches.open(AUDIO_CACHE).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r && r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    if (r && r.ok && u.startsWith(self.location.origin)) { const cp = r.clone(); caches.open(CACHE_NAME).then((c) => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match("./index.html"))));
});
