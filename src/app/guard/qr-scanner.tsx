"use client";

import { useEffect, useRef, useState } from "react";

const ELEMENT_ID = "vaultex-qr-scanner";

export function QrScanner({ onScan, onClose }: { onScan: (text: string) => void; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const stoppedRef = useRef(false);

  useEffect(() => {
    stoppedRef.current = false;
    let cancelled = false;

    async function start() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;

        const scanner = new Html5Qrcode(ELEMENT_ID);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const size = Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.8);
              return { width: size, height: size };
            },
          },
          (decodedText) => {
            if (stoppedRef.current) return;
            stoppedRef.current = true;
            scanner
              .stop()
              .catch(() => {})
              .finally(() => onScan(decodedText.trim()));
          },
          () => {
            // ignored: fires continuously while no QR code is in view
          },
        );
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
      scannerRef.current
        ?.stop()
        .catch(() => {});
    };
  }, [onScan]);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-4">
      <div id={ELEMENT_ID} className="aspect-square w-full overflow-hidden rounded-[20px] bg-black" />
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
