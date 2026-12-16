const CACHE = 'qurra-v120';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

function isHtml(response) {
  return (response.headers.get('content-type') || '').includes('text/html');
}
function cacheable(request, response) {
  if (!response || response.status !== 200 || response.type === 'opaque') return false;
  if (request.mode !== 'navigate' && isHtml(response)) return false;
  return true;
}
function putInCache(request, response) {
  if (!cacheable(request, response)) return Promise.resolve();
  const copy = response.clone();
  return caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
}
function offlineResponse() {
  return new Response('Konten belum tersedia offline. Sambungkan internet dulu ya.', {
    status: 504,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(CORE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('qurra-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.headers.has('range')) return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  if (url.searchParams.has('qurra-ping')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => { putInCache(request, response); return response; })
        .catch(() => caches.match('./index.html').then((r) => r || offlineResponse()))
    );
    return;
  }

  if (!sameOrigin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (isHtml(response)) return cached || offlineResponse();
          putInCache(request, response);
          return response;
        })
        .catch(() => cached || offlineResponse());
      return cached || network;
    })
  );
});
