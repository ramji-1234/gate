"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/components/button";
import { buildWhatsAppShareLink } from "@/lib/whatsapp";

// Prefers the device's native share sheet (lets the manager pick
// WhatsApp, SMS, email, anything) and falls back to a WhatsApp
// "click to chat" link on devices/browsers without one, e.g. desktop.
export function ShareScheduleButton({ text }: { text: string }) {
  async function handleShare() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Duty schedule", text });
        return;
      } catch (err) {
        // AbortError means the person cancelled the share sheet themselves
        // - leave it alone. Any other error (e.g. DataError) means sharing
        // genuinely failed, so fall through to the WhatsApp link below
        // instead of leaving the manager with no feedback at all.
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
      }
    }
    window.open(buildWhatsAppShareLink(text), "_blank", "noopener,noreferrer");
  }

  return (
    <Button
      type="button"
      variant="outline"
      icon={<Share2 className="h-5 w-5" aria-hidden="true" />}
      onClick={handleShare}
      fullWidth={false}
    >
      Share this week
    </Button>
  );
}
