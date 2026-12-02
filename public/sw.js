// A small, deliberately limited service worker. It does not cache or
// serve app pages or data offline (that would show stale estate data,
// which is worse than no data). Its only job is: if a page navigation
// fails because there is no network at all, show a friendly offline
// page instead of the browser's own error screen.
const CACHE_NAME = "guardu-offline-v1";
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.add(OFFLINE_URL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(() => caches.open(CACHE_NAME).then((cache) => cache.match(OFFLINE_URL))),
  );
});
