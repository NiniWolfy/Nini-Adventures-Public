const CACHE_NAME = 'nini-adventures-v1';
const CACHE_PREFIX = 'nini-adventures-';
const APP_ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './style.css',
    './navigation-jeux.js',
    './nini-bubulles.js',
    './nini-jump.js',
    './nini-tetris.js',
    './nini-rush.js',
    './nini-beat.js',
    './assets/icons/icon-192.png',
    './assets/icons/icon-512.png',
    './assets/icons/apple-touch-icon.png',
    './assets/nini-rush-runner.svg',
    './assets/niniwolfy-rush.png',
    './assets/three.core.min.js',
    './assets/three.full.min.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== 'GET' || url.origin !== self.location.origin) return;

    event.respondWith(
        (async () => {
            const cache = await caches.open(CACHE_NAME);
            const cachedResponse = await cache.match(request);
            if (cachedResponse) return cachedResponse;

            try {
                const response = await fetch(request);
                if (response.ok) {
                    await cache.put(request, response.clone());
                }
                return response;
            } catch {
                if (request.mode === 'navigate') {
                    return cache.match('./index.html');
                }
                return new Response('Hors ligne', {
                    status: 503,
                    statusText: 'Service Unavailable'
                });
            }
        })()
    );
});
