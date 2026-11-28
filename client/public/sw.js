// Ice & Fire POS Service Worker - Instant Cache First for Hashed Assets & Dish Photos
const CACHE_NAME = "ice-fire-pos-v34";
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/logo.png",
  "/logo-thermal.png",
  "/favicon.png",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
  "/dishes/2.jpg",
  "/dishes/13.jpg",
  "/dishes/21.jpg",
  "/dishes/26.jpg",
  "/dishes/48.jpg",
  "/dishes/36.jpg",
  "/dishes/52.jpg",
  "/dishes/66.jpg",
  "/dishes/28.jpg",
  "/dishes/41.jpg",
  "/dishes/73.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate immediately and purge all legacy caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("[ServiceWorker] Purging old cache:", key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // NEVER cache API requests, Firebase requests, or data URLs
  if (
    url.pathname.startsWith("/api/") || 
    url.pathname.startsWith("/uploads/") ||
    url.hostname.includes("firestore.googleapis.com") ||
    url.hostname.includes("firebase") ||
    event.request.url.startsWith("data:")
  ) {
    return;
  }

  // Navigation requests (HTML) -> Network first, fallback to cached index.html
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match("/index.html"))
    );
    return;
  }

  // Hashed JS/CSS (/assets/) & Static Dishes (/dishes/) -> Cache First (Instant 0ms speed!)
  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/dishes/")) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  // Other static assets (icons, fonts) -> Stale-while-revalidate
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((response) => {
        if (response && response.status === 200 && event.request.method === "GET") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
