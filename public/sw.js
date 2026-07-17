const CACHE_NAME = "fz-cache-v1";
const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/favicon.svg",
  "/manifest.json"
];

// Install Event
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Caching app shell assets...");
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Activate Event
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("Removing old cache version:", key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event with Offline Fallback
self.addEventListener("fetch", (e) => {
  // Only intercept HTTP/HTTPS requests (avoid chrome-extension:// or firebase protocols)
  if (!e.request.url.startsWith("http")) return;

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      
      return fetch(e.request)
        .then((networkResponse) => {
          // Cache newly fetched static assets dynamically
          if (
            networkResponse && 
            networkResponse.status === 200 && 
            (e.request.url.includes("/assets/") || e.request.url.endsWith(".svg") || e.request.url.endsWith(".png"))
          ) {
            const responseCopy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(e.request, responseCopy);
            });
          }
          return networkResponse;
        })
        .catch((err) => {
          // If offline and request is a page navigation, return cached index.html shell
          if (e.request.mode === "navigate") {
            return caches.match("/index.html").then((response) => {
              return response || new Response("Offline. Please check your connection.", {
                status: 503,
                statusText: "Service Unavailable",
                headers: { "Content-Type": "text/html" }
              });
            });
          }
          throw err;
        });
    })
  );
});
