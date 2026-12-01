import { signOut } from "@/app/login/actions";

export function RoleShell({
  badge,
  fullName,
  estateName,
  extra,
  children,
}: {
  badge: string;
  fullName: string;
  estateName: string;
  extra?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col bg-bg">
      <header className="flex items-center justify-between bg-navy px-6 py-5 text-white">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">{badge}</p>
          <h1 className="text-xl font-bold">{fullName}</h1>
          <p className="text-sm text-white/70">
            {estateName}
            {extra ? ` · ${extra}` : ""}
          </p>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="h-11 rounded-lg border border-white/30 px-4 text-sm font-semibold text-white active:bg-white/10"
          >
            Sign out
          </button>
        </form>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-6 py-6">{children}</div>
    </main>
  );
}
