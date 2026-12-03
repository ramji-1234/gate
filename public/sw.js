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

// A visitor was let in or turned away - shows a system notification even
// if the app isn't open. The payload is plain JSON sent from the server
// (see src/lib/push.ts), not anything push services define themselves.
self.addEventListener("push", (event) => {
  let payload = { title: "Vaultex", body: "", url: "/resident" };
  try {
    payload = { ...payload, ...event.data.json() };
  } catch {
    // Ignore a malformed or missing payload; the fallback above still shows something.
  }

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(payload.title, {
        body: payload.body,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        data: { url: payload.url },
      }),
      // Tell any open tab to refresh its data right away, so a resident
      // already looking at the app sees the pass's new status instantly
      // instead of only finding out when they next navigate.
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
        for (const client of clients) client.postMessage({ type: "vaultex-push" });
      }),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/resident";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(url) && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(url);
      }
    }),
  );
});
