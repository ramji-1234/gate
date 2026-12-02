import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-bg px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={56} height={56} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/wordmark.png" alt="Vaultex" width={180} height={67} className="-mt-1" />
      <h1 className="mt-2 text-2xl font-bold text-navy">You&apos;re offline</h1>
      <p className="max-w-sm text-base text-navy/70">
        Vaultex needs an internet connection to check codes, create passes, and load the log.
        Check your signal or Wi-Fi, then try again.
      </p>
      <Link
        href="/"
        className="flex h-14 items-center justify-center rounded-xl bg-accent px-6 text-lg font-semibold text-white"
      >
        Try again
      </Link>
    </main>
  );
}
