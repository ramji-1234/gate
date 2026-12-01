import { signIn } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-bg px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-navy">GuardU</h1>
          <p className="mt-2 text-base text-navy/70">
            Sign in to manage estate visitor access.
          </p>
        </div>

        <form action={signIn} className="flex flex-col gap-4">
          {error ? (
            <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          ) : null}

          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Email</span>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              className="h-14 rounded-xl border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-navy">Password</span>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              className="h-14 rounded-xl border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
            />
          </label>

          <button
            type="submit"
            className="mt-2 h-14 rounded-xl bg-accent text-lg font-semibold text-white transition-colors active:bg-accent/80"
          >
            Sign in
          </button>
        </form>
      </div>
    </main>
  );
}
