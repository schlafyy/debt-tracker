// Offline copy of the app. Network first, so a new version always wins when there is a connection;
// the cached copy is only used when the network fails.
const CACHE = 'debts-1';
const SHELL = ['./', 'style.css', 'app.js', 'logic.js', 'ro.js', 'manifest.webmanifest',
  'assets/fonts/archivo-latin.woff2', 'assets/fonts/archivo-latin-ext.woff2', 'assets/icon-180.png'];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (ev) => {
  if (ev.request.method !== 'GET' || new URL(ev.request.url).origin !== location.origin) return;
  ev.respondWith(
    // no-cache: ask the server every time, or the phone keeps an old version for ten minutes after an update
    fetch(ev.request, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((cache) => cache.put(ev.request, copy)); }
        return res;
      })
      .catch(() => caches.match(ev.request, { ignoreSearch: true }).then((hit) => hit ?? Response.error())),
  );
});
