const CACHE_NAME = "campus-link-static-v45-github-star-copy";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
];
const NETWORK_FIRST_ASSETS = [
  "/",
  "/index.html",
  "/app.js",
  "/styles.css",
  "/stats.html",
  "/stats.js",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        STATIC_ASSETS.map((asset) => cache.add(new Request(asset, { cache: "reload" })))
      ))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((cacheName) => cacheName !== CACHE_NAME)
          .map((cacheName) => caches.delete(cacheName))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin || requestUrl.pathname.includes("/api/")) {
    return;
  }

  if (event.request.mode === "navigate" || shouldUseNetworkFirst(requestUrl.pathname)) {
    event.respondWith(networkFirst(event.request, event.request.mode === "navigate" ? "./index.html" : ""));
    return;
  }

  event.respondWith(
    cacheFirst(event.request)
  );
});

function shouldUseNetworkFirst(pathname) {
  return NETWORK_FIRST_ASSETS.some((assetPath) => pathname === assetPath || pathname.endsWith(assetPath));
}

function cacheFirst(request) {
  return caches.match(request)
    .then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetchAndCache(request);
    })
    .catch(() => Response.error());
}

function networkFirst(request, fallbackUrl) {
  return fetchAndCache(request, true)
    .catch(() => caches.match(request))
    .then((response) => {
      if (response) {
        return response;
      }

      return fallbackUrl ? caches.match(fallbackUrl) : null;
    })
    .then((response) => response || Response.error());
}

function fetchAndCache(request, forceReload = false) {
  const fetchRequest = forceReload
    ? new Request(request, { cache: "reload" })
    : request;

  return fetch(fetchRequest)
    .then((response) => {
      if (!response || response.status !== 200 || response.type !== "basic") {
        return response;
      }

      const responseToCache = response.clone();
      caches.open(CACHE_NAME)
        .then((cache) => cache.put(request, responseToCache))
        .catch(() => {});
      return response;
    });
}
