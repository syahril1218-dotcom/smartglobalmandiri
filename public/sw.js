// Minimal service worker for PWA install prompt support
// Supaya beforeinstallprompt event bisa muncul di Android Chrome

const CACHE_NAME = 'sgm-card-v1'

// Install event — cache shell
self.addEventListener('install', (event) => {
  self.skipWaiting()
})

// Activate event — cleanup old cache
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    })
  )
  self.clients.claim()
})

// Fetch event — minimal handler (network-first, fallback to cache)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  )
})
