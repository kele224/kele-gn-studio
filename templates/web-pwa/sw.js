// Service Worker — {{APP_NAME}} — {{SIGNATURE}}
const CACHE = "{{APP_SLUG}}-v1";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(["./", "./index.html", "./styles.css", "./app.js", "./manifest.json"])).catch(() => {}));
});
self.addEventListener("fetch", e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
