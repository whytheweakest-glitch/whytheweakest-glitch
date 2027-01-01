const scope = new URL(self.registration.scope);
const cachePrefix = `whytheweekest-orbit:${scope.pathname}:`;
const cacheName = cachePrefix + 'v42';
const shell = [
  'offline.html', 'chess.html', 'site-ui.js?v=12', 'site-language.css?v=3', 'site-language.js?v=3', 'style.css?v=steady-media', 'orbit.css?v=19',
  'assets/montserrat-latin-wght-normal.woff2', 'assets/montserrat-cyrillic-wght-normal.woff2',
  'chess.css', 'chess-pieces.mjs', 'chess-game.mjs?v=2', 'chess-rules.mjs', 'chess-worker.mjs', 'vendor/chess.mjs', 'assets/favicon-sphere-32.png?v=2',
];
const offlinePage = new URL('offline.html', scope).href;
const gamePage = new URL('chess.html', scope).href;
const cachedAssets = new Set(shell.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName)
    .then(cache => cache.addAll(shell.map(path => new Request(new URL(path, scope), { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope.href)) return;
  if (request.mode === 'navigate') {
    const path = new URL(request.url).pathname;
    const fallback = path === new URL(gamePage).pathname || path === new URL('buffer.html',scope).pathname ? gamePage : offlinePage;
    event.respondWith(fetch(request).catch(async () => (await (await caches.open(cacheName)).match(fallback)) ?? Response.error()));
  } else if (cachedAssets.has(request.url)) {
    event.respondWith(fetch(request).catch(async () => (await (await caches.open(cacheName)).match(request)) ?? Response.error()));
  }
});
