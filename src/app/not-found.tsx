import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-bg px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={56} height={56} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/wordmark.png" alt="Vaultex" width={180} height={67} className="-mt-1" />
      <h1 className="mt-2 text-2xl font-bold text-navy">404 · Page not found</h1>
      <p className="max-w-sm text-base text-navy/70">
        That page doesn&apos;t exist, or you don&apos;t have access to it.
      </p>
      <Link
        href="/"
        className="flex h-14 items-center justify-center rounded-xl bg-accent px-6 text-lg font-semibold text-white"
      >
        Go home
      </Link>
    </main>
  );
}
