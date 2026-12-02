"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { subscribeToPush, unsubscribeFromPush } from "./actions";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

type Status = "checking" | "unsupported" | "enabled" | "disabled" | "denied";

// Lets a resident turn on push notifications for their own visitors being
// let in or turned away at the gate. Quietly hides itself on browsers
// that don't support web push at all, rather than showing a dead-end
// button.
export function PushNotificationsToggle() {
  const [status, setStatus] = useState<Status>("checking");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        setStatus("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setStatus("denied");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (!cancelled) setStatus(sub ? "enabled" : "disabled");
    }
    check();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enable() {
    setPending(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        return;
      }
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        setStatus("unsupported");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });
      const json = sub.toJSON();
      if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
        await subscribeToPush({
          endpoint: json.endpoint,
          keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
        });
      }
      setStatus("enabled");
    } finally {
      setPending(false);
    }
  }

  async function disable() {
    setPending(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await unsubscribeFromPush(sub.endpoint);
        await sub.unsubscribe();
      }
      setStatus("disabled");
    } finally {
      setPending(false);
    }
  }

  if (status === "unsupported" || status === "checking") {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-navy">Visitor notifications</p>
        <p className="text-xs text-navy/60">
          {status === "denied"
            ? "Blocked in your browser settings. Allow notifications for this site to turn it back on."
            : "Get notified the moment your visitor is let in or turned away at the gate."}
        </p>
      </div>
      {status === "enabled" ? (
        <Button type="button" variant="outline" size="sm" fullWidth={false} loading={pending} onClick={disable}>
          Turn off
        </Button>
      ) : status === "disabled" ? (
        <Button type="button" size="sm" fullWidth={false} loading={pending} onClick={enable}>
          Turn on
        </Button>
      ) : null}
    </div>
  );
}
