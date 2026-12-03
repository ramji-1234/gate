"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/components/button";

// WhatsApp's "click to chat" link can only prefill text, never attach an
// image, so the visitor only ever gets the 6-digit code, not the QR code
// itself. This lets a resident forward the actual QR image through
// whatever app they choose (the device's native share sheet), or falls
// back to just downloading it if the browser has no share sheet.
export function ShareQrButton({
  qrDataUrl,
  visitorName,
  code,
}: {
  qrDataUrl: string;
  visitorName: string;
  code: string;
}) {
  async function handleShare() {
    const response = await fetch(qrDataUrl);
    const blob = await response.blob();
    const file = new File([blob], `${code}-qr.png`, { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: `Gate code for ${visitorName}`,
          text: "Show this QR code to the guard at the gate.",
        });
      } catch {
        // The person cancelled the share sheet; nothing to do.
      }
      return;
    }

    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${code}-qr.png`;
    link.click();
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="max-w-sm"
      icon={<Share2 className="h-5 w-5" aria-hidden="true" />}
      onClick={handleShare}
    >
      Share QR code
    </Button>
  );
}
