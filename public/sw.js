const CACHE_NAME = "beresmi-pwa-v5";
const STATIC_ASSETS = [
  "/",
  "/offline",
  "/manifest.json",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/categories/tukang-bangunan.svg",
  "/icons/categories/servis-ac-elektronik.svg",
  "/icons/categories/jasa-jahit.svg",
  "/icons/categories/sedot-wc.svg",
  "/icons/categories/tukang-ledeng-pipa.svg",
  "/icons/categories/servis-motor-mobil-panggilan.svg",
];

const PRIVATE_PREFIXES = [
  "/admin",
  "/history",
  "/provider/",
  "/onboarding/",
  "/chat/",
  "/request/",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(() => undefined);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache real-time dispatch, chat, or auth APIs
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Navigation requests: network-first, cache only public routes, fallback to /offline
  if (request.mode === "navigate") {
    const isPrivate = PRIVATE_PREFIXES.some((prefix) =>
      url.pathname.startsWith(prefix)
    );
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && !isPrivate) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          if (!isPrivate) {
            const cached = await caches.match(request);
            if (cached) return cached;
          }
          const offlinePage = await caches.match("/offline");
          if (offlinePage) return offlinePage;
          return new Response("Offline - Beresmi", {
            status: 503,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        })
    );
    return;
  }

  // Static assets: only cache hashed immutable Next.js assets (never unhashed dev chunks)
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          const cacheControl = response.headers.get("cache-control") || "";
          if (response.ok && cacheControl.includes("immutable")) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  if (
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.json"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
  }
});
