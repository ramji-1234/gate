import { redirect } from "next/navigation";
import { AlertCircle, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/button";
import { setNewPassword } from "./actions";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(
      `/login?error=${encodeURIComponent("That reset link is invalid or has expired. Please request a new one.")}`,
    );
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-bg px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <h1 className="text-2xl font-bold text-navy">Set a new password</h1>
          <p className="mt-2 text-base text-navy/70">Choose a new password for {user.email}.</p>
        </div>

        <form action={setNewPassword} className="flex flex-col gap-4">
          {error ? (
            <p className="flex animate-[banner-in_0.25s_ease-out] items-start gap-2 rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}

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
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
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
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
            />
          </label>

          <Button type="submit" size="lg" className="mt-2" loadingText="Updating...">
            Update password
          </Button>
        </form>
      </div>
    </main>
  );
}
