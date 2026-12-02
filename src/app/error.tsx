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
      <h1 className="text-2xl font-bold text-navy">Something went wrong</h1>
      <p className="max-w-sm text-base text-navy/70">
        Please try again. If this keeps happening, check your connection or contact your
        estate manager.
      </p>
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
