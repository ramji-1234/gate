import { AlertCircle, ChevronLeft, Mail } from "lucide-react";
import { Button } from "@/components/button";
import { LinkButton } from "@/components/link-button";
import { requestPasswordReset } from "./actions";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-bg px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <h1 className="text-2xl font-bold text-navy">Forgot your password?</h1>
          <p className="mt-2 text-base text-navy/70">
            Enter your email and we&apos;ll send you a link to set a new one.
          </p>
        </div>

        <form action={requestPasswordReset} className="flex flex-col gap-4">
          {error ? (
            <p className="flex animate-[banner-in_0.25s_ease-out] items-start gap-2 rounded-[20px] bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}

          <label className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">
              <Mail className="h-4 w-4 text-navy/50" aria-hidden="true" />
              Email
            </span>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              className="h-14 rounded-[20px] border border-navy/15 bg-white px-4 text-lg text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
            />
          </label>

          <Button type="submit" size="lg" className="mt-2" loadingText="Sending...">
            Send reset link
          </Button>

          <LinkButton
            href="/login"
            variant="ghost"
            size="md"
            icon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
          >
            Back to sign in
          </LinkButton>
        </form>
      </div>
    </main>
  );
}
