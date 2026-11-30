// Service Worker para Teodos Minimarket PWA (Network-First)
const CACHE_NAME = 'teodos-pwa-v2';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Solo interceptar peticiones GET hacia el mismo origen
  if (event.request.method !== 'GET') return;
  
  const url = new URL(event.request.url);

  // No cachear llamadas a Supabase, hot-reloading de desarrollo o HMR
  if (
    url.hostname.includes('supabase.co') ||
    url.pathname.includes('/_next/webpack-hmr') ||
    url.pathname.includes('webpack')
  ) {
    return;
  }

  // Estrategia Network-First: Siempre pedir la versión más fresca al servidor Next.js
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Guardar copia offline de recursos exitosos
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // En caso de corte de red (offline), servir desde caché
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
          return new Response('Sin conexión a internet', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        });
      })
  );
});
