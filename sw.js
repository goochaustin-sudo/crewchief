const CACHE = 'crewchief-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// Install: cache the app shell and activate this version right away
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activate: delete caches from older versions and take control of open pages
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch: network first so online users get the latest version.
// If the network is slow or fails, use the cached copy.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(new Promise(resolve => {
    const fromCache = () =>
      caches.match(event.request, { ignoreSearch: true });

    // After 4 seconds, use the cached copy if there is one
    const timer = setTimeout(() => {
      fromCache().then(hit => { if (hit) resolve(hit); });
    }, 4000);

    fetch(event.request)
      .then(response => {
        clearTimeout(timer);
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
        }
        resolve(response);
      })
      .catch(() => {
        clearTimeout(timer);
        fromCache().then(hit => resolve(hit || Response.error()));
      });
  }));
});
