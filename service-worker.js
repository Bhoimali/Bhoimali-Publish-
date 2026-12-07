
const CACHE_NAME = "bhoimali-images-v1";

const IMAGE_HOSTS = [
  location.hostname,
  "res.cloudinary.com"
];

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key => key.startsWith("bhoimali-images-") &&
                         key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  const isImage =
    request.destination === "image" ||
    /\.(jpg|jpeg|png|webp|gif|avif)(\?.*)?$/i.test(url.href);

  const allowedHost = IMAGE_HOSTS.includes(url.hostname);

  if (!isImage || !allowedHost) return;

  // केवल HTTP/HTTPS की सुरक्षित तस्वीरें Cache करें
  if (url.protocol !== "https:") return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      const cached = await cache.match(request);

      if (cached) return cached;

      try {
        const response = await fetch(request);

        if (
          response.ok &&
          response.type === "basic" ||
          response.type === "cors"
        ) {
          await cache.put(request, response.clone());
        }

        return response;

      } catch (error) {

        return new Response("", {
          status: 503,
          statusText: "Image not available offline"
        });
      }
    })()
  );
});
