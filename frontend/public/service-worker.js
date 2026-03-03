/* eslint-disable no-restricted-globals */

// This service worker can be customized!
// See https://developers.google.com/web/tools/workbox/modules
// for the list of available Workbox modules, or add any other
// code you'd like.

const APP_SHELL_CACHE = 'brainet-app-shell-v2';
const STATIC_CACHE = 'brainet-static-v2';
const CACHE_PREFIX = 'brainet-';
const urlsToCache = ['/', '/index.html', '/logo.png', '/manifest.json'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(APP_SHELL_CACHE)
            .then((cache) => {
                return cache.addAll(urlsToCache);
            })
    );
    self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const requestUrl = new URL(event.request.url);
    const isSameOrigin = requestUrl.origin === self.location.origin;

    if (isSameOrigin && requestUrl.pathname.startsWith('/api/')) {
        event.respondWith(fetch(event.request));
        return;
    }

    const destination = event.request.destination;

    if (event.request.mode === 'navigate' || destination === 'document') {
        event.respondWith(networkFirst(event.request, APP_SHELL_CACHE));
        return;
    }

    if (destination === 'script' || destination === 'style' || destination === 'worker' || destination === 'manifest') {
        event.respondWith(networkFirst(event.request, STATIC_CACHE));
        return;
    }

    if (destination === 'image' || destination === 'font') {
        event.respondWith(cacheFirst(event.request, STATIC_CACHE));
        return;
    }

    event.respondWith(networkFirst(event.request, STATIC_CACHE));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    const isCurrent = cacheName === APP_SHELL_CACHE || cacheName === STATIC_CACHE;
                    if (cacheName.startsWith(CACHE_PREFIX) && !isCurrent) {
                        return caches.delete(cacheName);
                    }
                    return null;
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

async function networkFirst(request, cacheName) {
    const cache = await caches.open(cacheName);

    try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
            try {
                await cache.put(request, networkResponse.clone());
            } catch (_) {
                // Ignore non-cacheable responses (e.g. partial 206)
            }
        }
        return networkResponse;
    } catch (error) {
        const cached = await cache.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
            const fallback = await cache.match('/index.html');
            if (fallback) return fallback;
        }
        throw error;
    }
}

async function cacheFirst(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
            try {
                await cache.put(request, networkResponse.clone());
            } catch (_) {
                // Ignore non-cacheable responses (e.g. partial 206)
            }
        }
        return networkResponse;
    } catch (error) {
        if (request.destination === 'image') {
            const fallback = await cache.match('/logo.png');
            if (fallback) return fallback;
        }
        throw error;
    }
}
