"use client";

import { useEffect } from "react";

export default function Error({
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
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-bg px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={56} height={56} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/wordmark.png" alt="Vaultex" width={180} height={67} className="-mt-1" />
      <h1 className="mt-2 text-2xl font-bold text-navy">Something went wrong</h1>
      <p className="max-w-sm text-base text-navy/70">
        Please try again. If this keeps happening, check your connection or contact your
        estate manager.
      </p>
      {error.digest ? <p className="text-xs text-navy/40">Reference: {error.digest}</p> : null}
      <button
        type="button"
        onClick={() => reset()}
        className="flex h-14 items-center justify-center rounded-xl bg-accent px-6 text-lg font-semibold text-white"
      >
        Try again
      </button>
    </main>
  );
}
