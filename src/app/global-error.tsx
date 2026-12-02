"use client";

import { useEffect } from "react";

// Only used if the root layout itself throws, which is rare. It replaces
// the whole page (including <html> and <body>), so it cannot rely on the
// app's usual Tailwind classes being available and uses inline styles
// instead, following Next.js's own recommended pattern for this file.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f2f7fb", color: "#061a2e", fontFamily: "sans-serif" }}>
        <main
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "100vh",
            gap: 16,
            padding: 24,
            textAlign: "center",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={56} height={56} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark.png" alt="Vaultex" width={180} height={67} style={{ marginTop: -4 }} />
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0, marginTop: 8 }}>Something went wrong</h1>
          <p style={{ maxWidth: 400, margin: 0 }}>
            Please reload the page. If this keeps happening, contact your estate manager.
          </p>
          {error.digest ? (
            <p style={{ fontSize: 12, color: "#061a2e99", margin: 0 }}>Reference: {error.digest}</p>
          ) : null}
          <button
            type="button"
            onClick={() => reset()}
            style={{
              height: 56,
              borderRadius: 12,
              background: "#00a3ff",
              color: "white",
              fontWeight: 600,
              padding: "0 24px",
              border: "none",
              fontSize: 18,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
