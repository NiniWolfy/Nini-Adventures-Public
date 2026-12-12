const CACHE_NAME = 'nini-adventures-v34';
const CACHE_PREFIX = 'nini-adventures-';
const APP_ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './style.css',
    './da-nini.css',
    './navigation-jeux.js',
    './titre-demarrage.js',
    './projet-panneau.js',
    './assets/fonts/LuckiestGuy-Regular.ttf',
    './assets/fonts/LilitaOne-Regular.ttf',
    './nini-bubulles.js',
    './nini-jump.js',
    './nini-tetris.js',
    './music/Tetrisou.mp3',
    './assets/nini-tetris-matin.png',
    './assets/nini-depart.png',
    './assets/nini-page-haut.png',
    './assets/nini-tetris-jour.png',
    './assets/nini-tetris-emotions.png',
    './assets/combo/combo1.mp3',
    './assets/combo/combo2.mp3',
    './assets/combo/combo3.mp3',
    './assets/combo/combo4.mp3',
    './assets/applaudissements.mp3',
    './nini-rush.js',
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

            // Pages, styles et scripts : réseau d'abord pour toujours afficher la dernière version
            if (request.mode === 'navigate' || ['style', 'script'].includes(request.destination)) {
                try {
                    const fresh = await fetch(request, { cache: 'no-cache' });
                    if (fresh.ok) {
                        await cache.put(request, fresh.clone());
                        return fresh;
                    }
                } catch {
                    // Hors ligne : on utilise la copie en cache
                }
            }

            const cachedResponse = await cache.match(request);
            if (cachedResponse) {
                const range = request.headers.get('Range');
                if (range && url.pathname.endsWith('/music/Tetrisou.mp3')) {
                    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
                    const blob = await cachedResponse.blob();
                    if (match && (match[1] || match[2])) {
                        const start = match[1]
                            ? Number(match[1])
                            : Math.max(0, blob.size - Number(match[2]));
                        const end = match[1] && match[2]
                            ? Math.min(Number(match[2]), blob.size - 1)
                            : blob.size - 1;
                        if (Number.isSafeInteger(start) && Number.isSafeInteger(end) &&
                            start <= end && start < blob.size) {
                            return new Response(blob.slice(start, end + 1, blob.type), {
                                status: 206,
                                headers: {
                                    'Content-Type': blob.type || 'audio/mpeg',
                                    'Content-Length': String(end - start + 1),
                                    'Content-Range': `bytes ${start}-${end}/${blob.size}`,
                                    'Accept-Ranges': 'bytes'
                                }
                            });
                        }
                    }
                    return new Response(null, {
                        status: 416,
                        headers: { 'Content-Range': `bytes */${blob.size}` }
                    });
                }
                return cachedResponse;
            }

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
