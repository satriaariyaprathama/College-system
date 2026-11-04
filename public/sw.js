// Minimal PWA Service Worker for Kuliah Hub
const CACHE_NAME = 'kuliah-hub-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass through network requests, fulfilling Chrome PWA installability requirements
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
