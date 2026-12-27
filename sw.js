// sw.js - Service Worker untuk Caching Offline
const CACHE_NAME = 'admin-guru-v3';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './manifest.json',
    './js/db.js',
    './js/master.js',
    './js/jadwal.js',
    './js/jurnal.js',
    './js/nilai.js',
    './js/backup.js',
    './js/laporan.js',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js',
    'https://unpkg.com/dexie@4.0.10/dist/dexie.js'
];

// Instalasi: simpan semua file penting ke cache
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// Aktivasi: bersihkan cache versi lama jika ada
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
            )
        )
    );
    self.clients.claim();
});

// Fetch: ambil dari cache dulu agar cepat & jalan offline
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request).then(cachedResponse => {
            return cachedResponse || fetch(event.request).catch(() => {
                // Jika offline dan halaman belum di-cache, kembalikan index.html
                if (event.request.mode === 'navigate') {
                    return caches.match('./index.html');
                }
            });
        })
    );
});