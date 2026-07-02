// 汉字射击大作战 - Service Worker
const CACHE_NAME = 'hanzi-shooter-v1';
const ASSETS = [
    '/',
    '/index.html',
    '/css/style.css',
    '/manifest.json',
    '/js/audio.js',
    '/js/enemies.js',
    '/js/entities.js',
    '/js/game.js',
    '/js/main.js',
    '/js/quiz.js',
    '/js/renderer.js',
    '/js/storage.js',
    '/js/ui.js',
    '/js/weapons.js',
    '/data/characters.json',
    '/data/poems.json',
    '/data/meta.json',
    '/icon-192.png',
    '/icon-512.png'
];

self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
        ))
    );
    self.clients.claim();
});

self.addEventListener('fetch', e => {
    e.respondWith(
        caches.match(e.request).then(cached => cached || fetch(e.request))
    );
});
