"use client";

import { useEffect, useRef, useState } from "react";

const ELEMENT_ID = "vaultex-qr-scanner";

export function QrScanner({ onScan, onClose }: { onScan: (text: string) => void; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const stoppedRef = useRef(false);

  // Belt-and-braces on top of scanner.stop(): grab the actual camera stream
  // ourselves and stop every track directly, so the device's camera-in-use
  // indicator always clears even if the library's own cleanup doesn't run.
  function stopCameraTracks() {
    const video = document.querySelector<HTMLVideoElement>(`#${ELEMENT_ID} video`);
    const stream = video?.srcObject;
    if (stream instanceof MediaStream) {
      stream.getTracks().forEach((track) => track.stop());
    }
  }

  useEffect(() => {
    stoppedRef.current = false;
    let cancelled = false;

    async function start() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;

        const scanner = new Html5Qrcode(ELEMENT_ID);
        scannerRef.current = scanner;

        const config = { fps: 10 };
        const onDecoded = (decodedText: string) => {
          if (stoppedRef.current) return;
          stoppedRef.current = true;
          scanner
            .stop()
            .catch(() => {})
            .finally(() => {
              stopCameraTracks();
              onScan(decodedText.trim());
            });
        };
        const onFrameFailure = () => {
          // ignored: fires continuously while no QR code is in view
        };

        try {
          // Phones have a rear ("environment") camera; laptops usually only
          // have a front one, which this won't match.
          await scanner.start({ facingMode: "environment" }, config, onDecoded, onFrameFailure);
        } catch {
          if (cancelled) return;
          try {
            await scanner.start({ facingMode: "user" }, config, onDecoded, onFrameFailure);
          } catch {
            if (cancelled) return;
            const cameras = await Html5Qrcode.getCameras();
            if (cancelled || cameras.length === 0) throw new Error("no camera available");
            await scanner.start(cameras[0].id, config, onDecoded, onFrameFailure);
          }
        }
      } catch {
        if (!cancelled) {
          setError("Could not open the camera. Check camera permission, or use the keypad instead.");
        }
      }
    }

    start();

    return () => {
      cancelled = true;
      stoppedRef.current = true;
      // Html5Qrcode.stop() throws synchronously (not a rejected promise)
      // when called on a scanner that isn't currently running - which
      // happens here whenever a scan already succeeded and called stop()
      // itself just before this cleanup runs. A plain .catch() doesn't
      // catch that, so it needs a try/catch around the call itself.
      try {
        scannerRef.current?.stop().catch(() => {});
      } catch {
        // already stopped (or never started) - nothing to clean up
      }
      stopCameraTracks();
    };
  }, [onScan]);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <div id={ELEMENT_ID} className="aspect-square w-full overflow-hidden rounded-[20px] bg-black" />
      {!error ? (
        <p className="text-center text-sm text-navy/60">
          Point the camera at the QR code - it scans on its own, no need to tap anything.
        </p>
      ) : null}
      {error ? (
        <p className="animate-[banner-in_0.2s_ease-out] text-center text-sm font-medium text-danger">{error}</p>
      ) : null}
      <button
        type="button"
        onClick={onClose}
        className="h-12 rounded-[20px] border border-navy/20 px-6 text-base font-semibold text-navy"
      >
        Cancel
      </button>
    </div>
  );
}
