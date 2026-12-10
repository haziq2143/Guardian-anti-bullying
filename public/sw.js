// GUARDIAN Privacy-First Minimal PWA Service Worker
// Caches ONLY the static offline emergency hotline page and app icon.
// NEVER caches /api/* responses or authenticated pages.

const CACHE_NAME = "guardian-offline-v1";
const OFFLINE_URL = "/offline-emergency.html";
const PRECACHE_ASSETS = [OFFLINE_URL, "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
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
  // Never intercept non-GET requests or any API endpoint.
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return;

  // For page navigations, always prefer network; fall back to offline emergency page only if offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(OFFLINE_URL);
        return cached || Response.error();
      })
    );
  }
});
