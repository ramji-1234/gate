"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Registers public/sw.js, which (1) shows a friendly offline page when
// there is no signal at all, and (2) tells this component to refresh the
// current page's data the instant a push notification arrives, so a
// resident already looking at the app sees a pass's status change live
// instead of only on their next navigation. If registration fails for any
// reason (older browser, blocked storage), the app still works exactly
// the same online; it just won't have that one fallback page offline or
// the instant refresh.
export function ServiceWorkerRegistration() {
  const router = useRouter();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => {});

    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "vaultex-push") {
        router.refresh();
      }
    }
    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () => navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [router]);

  return null;
}
