const CACHE_NAME = "scent-cabinet-v6";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./font.css",
  "./OFL.txt",
  "./icon.svg",
  "./manifest.webmanifest",
  "./manifest-public.webmanifest",
  "./art/atelier-day.jpg",
  "./art/atelier-night.jpg",
  "./bottles/nonfiction-gentle-night.jpg",
  "./bottles/shiro-parisian-shirt.jpg",
  "./bottles/aux-paradis-savon.jpg",
  "./bottles/aux-paradis-osmanthus.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Let external APIs & Fragrantica bottle CDN go straight to network / browser HTTP cache
  if (url.origin !== self.location.origin) return;

  // Cache-first for static heavy catalog, editorial photos, and local bottle images
  if (
    url.pathname.endsWith("/fragrantica-catalog.json") ||
    url.pathname.includes("/art/") ||
    url.pathname.includes("/bottles/")
  ) {
    event.respondWith(
      caches.match(req).then(
        (cached) =>
          cached ||
          fetch(req).then((res) => {
            if (res && res.status === 200) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
            }
            return res;
          })
      )
    );
    return;
  }

  // Network-first with cache update; instant cache fallback when offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === "navigate") {
            return caches.match("./index.html");
          }
          return new Response("Offline", { status: 503 });
        })
      )
  );
});
