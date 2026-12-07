
const CACHE_NAME = "bhoimali-offline-v1";

const STATIC_FILES = [
  "/",
  "/index.html"
];

// Install Service Worker
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      cache.addAll(STATIC_FILES)
    )
  );

  self.skipWaiting();
});

// Activate
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith("bhoimali-offline-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

// Cache same-origin and Cloudinary images
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;

  const isImage =
    request.destination === "image" ||
    /\.(jpg|jpeg|png|webp|gif|avif)(\?.*)?$/i.test(url.href);

  const isAllowed =
    url.origin === self.location.origin ||
    url.hostname === "res.cloudinary.com";

  if (!isImage || !isAllowed) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(request);

      if (cached) return cached;

      try {
        const response = await fetch(request);

        if (response.ok && response.type !== "opaque") {
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        return new Response("", {
          status: 503,
          statusText: "Image unavailable offline"
        });
      }
    })
  );
});

