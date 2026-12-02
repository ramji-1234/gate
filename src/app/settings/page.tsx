import { AlertCircle, Lock } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { RoleShell } from "@/components/role-shell";
import { Button } from "@/components/button";
import { changePassword } from "./actions";

const BADGE_BY_ROLE: Record<string, string> = {
  resident: "Resident",
  guard: "Guard",
  manager: "Manager",
};

const inputClass =
  "h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { profile, estateName, email } = await requireProfile();
  const { error } = await searchParams;

  return (
    <RoleShell badge={BADGE_BY_ROLE[profile.role] ?? "Settings"} fullName={profile.full_name} estateName={estateName}>
      <div className="flex flex-col gap-4">
        <h1 className="text-lg font-bold text-navy">Settings</h1>

        <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-navy">Change password</h2>
          <p className="text-sm text-navy/60">Signed in as {email}</p>

          {error ? (
            <p className="flex animate-[banner-in_0.25s_ease-out] items-start gap-2 rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}

          <form action={changePassword} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
                <Lock className="h-4 w-4 text-navy/50" aria-hidden="true" />
                New password
              </span>
              <input
                type="password"
                name="password"
                required
                minLength={8}
                autoComplete="new-password"
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-navy">Confirm new password</span>
              <input
                type="password"
                name="confirm_password"
                required
                minLength={8}
                autoComplete="new-password"
                className={inputClass}
              />
            </label>
            <Button type="submit" loadingText="Updating...">
              Update password
            </Button>
          </form>
        </section>
      </div>
    </RoleShell>
  );
}
