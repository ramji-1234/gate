"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { withToast } from "@/lib/toast-redirect";

// Never trust the request's Host header for this: an attacker can send
// any Host they like, and Supabase would happily embed it in the
// recovery link, sending the one-time code to them instead of us.
// localhost is still read from the request (there's nothing to spoof
// when you're testing on your own machine); everywhere else this comes
// from a fixed site URL, falling back to Vercel's own production URL.
async function resolveSiteOrigin(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("host");
  if (host && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))) {
    return `http://${host}`;
  }
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelUrl) return `https://${vercelUrl}`;
  return host ? `https://${host}` : "";
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();

  if (!email) {
    redirect("/login/forgot-password?error=Enter your email address.");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await resolveSiteOrigin()}/auth/confirm`,
  });

  // Same message whether or not that email has an account (and whether or
  // not the send itself failed), so this can't be used to check which
  // emails are registered.
  if (error) {
    redirect(withToast("/login", "error", "Could not send a reset link right now. Please try again."));
  }

  redirect(
    withToast(
      "/login",
      "success",
      "If that email has an account, a reset link is on its way.",
    ),
  );
}
