"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

// A small banner shown whenever the browser reports no network
// connection, so a failed code check or pass creation has an obvious
// explanation instead of looking like the app is broken.
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (online) return null;

  return (
    <div className="bg-danger px-4 py-2 text-center text-sm font-semibold text-white">
      You&apos;re offline. Some features won&apos;t work until you&apos;re back online.
    </div>
  );
}
