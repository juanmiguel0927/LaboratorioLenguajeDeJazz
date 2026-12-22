const CACHE_NAME = 'jazz-lab-v7';
const LOCAL_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './ICO.jpeg',
    './css/styles.css',
    './js/data.js',
    './js/theory.js',
    './js/notation.js',
    './js/audio.js',
    './js/backingTrack.js',
    './js/languageTools.js',
    './js/repertoireData.js',
    './js/repertoire.js',
    './js/analytics.js',
    './js/guidedMode.js',
    './js/earTrainer.js',
    './js/help.js',
    './js/app.js'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(LOCAL_ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;
            return fetch(event.request)
                .then(response => {
                    if (response && response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                    }
                    return response;
                })
                .catch(() => cached);
        })
    );
});
