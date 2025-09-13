
const CACHE_NAME = 'digipin-cache-v3';
const MAP_CACHE_NAME = 'digipin-map-tiles-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/index.tsx',
  '/manifest.json',
  '/icon-192x192.svg',
  '/icon-512x512.svg',
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache and caching assets');
        return cache.addAll(urlsToCache).catch(err => {
            console.error('Failed to cache all assets during install:', err);
            // Fallback to individual adds if addAll fails
            const promises = urlsToCache.map(url => {
                return cache.add(url).catch(addErr => console.warn(`Could not cache ${url}:`, addErr));
            });
            return Promise.all(promises);
        });
      })
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Strategy for map tiles: Cache first, falling back to network.
  // This allows for offline map viewing.
  if (url.hostname.includes('basemaps.cartocdn.com')) {
    event.respondWith(
      caches.open(MAP_CACHE_NAME).then(cache => {
        return cache.match(event.request).then(cachedResponse => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(event.request).then(networkResponse => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          });
        });
      })
    );
    return;
  }

  // Always go to the network for other API requests. Do not cache them.
  if (
    url.hostname.includes('openstreetmap.org') ||
    url.hostname.includes('qrserver.com') ||
    url.hostname.includes('supabase.co')
  ) {
    // By not calling event.respondWith(), we let the browser handle the request as normal.
    return;
  }

  // For all other requests (app assets), use a cache-first strategy.
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - return response
        if (response) {
          return response;
        }

        // Not in cache, go to network and cache the response for next time.
        return fetch(event.request).then(
          networkResponse => {
            // Check if we received a valid response to cache.
            // We only want to cache GET requests.
            if (!networkResponse || networkResponse.status !== 200 || event.request.method !== 'GET') {
              return networkResponse;
            }

            const responseToCache = networkResponse.clone();

            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });

            return networkResponse;
          }
        );
      })
  );
});

self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME, MAP_CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
