"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function PassCodeChip({ code, size = "md" }: { code: string; size?: "md" | "lg" }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be denied; there's nothing useful to do but skip the copy.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Code copied" : "Copy code"}
      className={`flex items-center gap-3 rounded-[20px] border-2 border-dashed border-accent/40 bg-accent/5 active:bg-accent/10 ${
        size === "lg" ? "px-6 py-4" : "px-4 py-2.5"
      }`}
    >
      <span
        className={`font-mono font-bold tracking-[0.15em] text-navy ${size === "lg" ? "text-5xl" : "text-2xl"}`}
      >
        {code}
      </span>
      {copied ? (
        <Check className={size === "lg" ? "h-6 w-6 text-success" : "h-5 w-5 text-success"} aria-hidden="true" />
      ) : (
        <Copy className={size === "lg" ? "h-6 w-6 text-navy/40" : "h-5 w-5 text-navy/40"} aria-hidden="true" />
      )}
    </button>
  );
}
