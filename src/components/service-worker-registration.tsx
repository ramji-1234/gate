"use client";

import { useEffect } from "react";

// Registers public/sw.js, which only exists to show a friendly offline
// page when there is no signal at all. If registration fails for any
// reason (older browser, blocked storage), the app still works exactly
// the same online; it just won't have that one fallback page offline.
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return null;
}
