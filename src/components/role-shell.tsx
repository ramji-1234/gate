import { Home, KeyRound, LogOut, Settings, ShieldCheck, Users } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { ConfirmDialog } from "./confirm-dialog";
import { Avatar } from "./avatar";
import { harareGreeting } from "@/lib/time";

const BADGE_ICONS: Record<string, typeof Home> = {
  Resident: Home,
  Guard: ShieldCheck,
  Manager: Users,
};

export function RoleShell({
  badge,
  fullName,
  estateName,
  extra,
  avatarUrl,
  mustChangePassword,
  children,
}: {
  badge: string;
  fullName: string;
  estateName: string;
  extra?: string;
  avatarUrl?: string | null;
  mustChangePassword?: boolean;
  children: ReactNode;
}) {
  const BadgeIcon = BADGE_ICONS[badge] ?? Home;

  return (
    <main className="flex flex-1 flex-col bg-bg">
      <header className="bg-gradient-to-br from-navy to-[#0a2744] px-6 py-5 text-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar
              src={avatarUrl}
              size={44}
              shape="rounded-[16px]"
              className="bg-white/10"
              fallback={<BadgeIcon className="h-6 w-6 text-accent" aria-hidden="true" />}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-white/60">
                <span className="font-semibold uppercase tracking-wide text-accent">{badge}</span>
                <span className="italic"> · {harareGreeting()}</span>
              </p>
              {/* The name always gets the truncation budget, not the greeting next to it. */}
              <h1 className="truncate text-lg font-bold leading-tight">{fullName}</h1>
              <p className="truncate text-sm text-white/70">
                {estateName}
                {extra ? ` · ${extra}` : ""}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/settings"
              aria-label="Settings"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[20px] border border-white/30 text-white active:bg-white/10"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Link>

            <ConfirmDialog
              triggerLabel="Sign out"
              triggerIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
              triggerClassName="flex h-11 w-11 shrink-0 items-center justify-center rounded-[20px] border border-white/30 text-white active:bg-white/10"
              hideTriggerLabel
              title="Sign out of Vaultex?"
              description="You'll need to sign in again to continue."
              confirmLabel="Sign out"
              confirmVariant="danger"
              onConfirm={signOut}
            />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-6 py-6">
        {mustChangePassword ? (
          <Link
            href="/settings"
            className="flex items-center gap-2 rounded-[20px] bg-accent/10 px-4 py-3 text-sm font-medium text-navy"
          >
            <KeyRound className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>
              You&apos;re still signing in with the temporary password your manager gave you.{" "}
              <span className="font-semibold text-accent underline">Change it in Settings</span>.
            </span>
          </Link>
        ) : null}
        {children}
      </div>
    </main>
  );
}
