
const CACHE_NAME = "bhoimali-images-v2";

const IMAGE_HOSTS = [
  self.location.hostname,
  "res.cloudinary.com"
];

// Service Worker Install
self.addEventListener("install", event => {
  self.skipWaiting();
});

// Service Worker Activate
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      // केवल पुराने Bhoimali Image Cache हटाएं
      await Promise.all(
        keys
          .filter(key =>
            key.startsWith("bhoimali-images-") &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// Image Cache System
self.addEventListener("fetch", event => {

  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  const isImage =
    request.destination === "image" ||
    /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(url.pathname);

  const allowedHost =
    IMAGE_HOSTS.includes(url.hostname);

  if (!isImage || !allowedHost) return;

  // केवल HTTPS Images
  if (url.protocol !== "https:") return;

  event.respondWith(
    (async () => {

      const cache = await caches.open(CACHE_NAME);

      // पहले Cache से Image प्राप्त करें
      const cached = await cache.match(request);

      if (cached) {
        return cached;
      }

      // Cache में नहीं है तो Network से लाएं
      try {

        const response = await fetch(request);

        if (
          response.ok &&
          (
            response.type === "basic" ||
            response.type === "cors"
          )
        ) {
          await cache.put(
            request,
            response.clone()
          );
        }

        return response;

      } catch (error) {

        // Offline और Cache में Image नहीं है
        return new Response("", {
          status: 503,
          statusText: "Image not available offline"
        });

      }

    })()
  );

});
