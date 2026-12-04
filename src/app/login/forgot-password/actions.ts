"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { withToast } from "@/lib/toast-redirect";

// The production URL this falls back to if neither NEXT_PUBLIC_SITE_URL
// nor Vercel's own VERCEL_PROJECT_PRODUCTION_URL is set - never the
// request's Host header, however that last-resort fallback is reached.
const FALLBACK_SITE_URL = "https://guardu-iqhm.vercel.app";

// Matches exactly localhost or 127.0.0.1, with an optional port - not
// "localhost.attacker.com" or "127.0.0.1.attacker.com", which a plain
// .startsWith() check would wrongly accept.
const LOCAL_HOST_RE = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

// Never trust the request's Host header for this beyond the exact-match
// localhost case above: an attacker can send any Host they like, and
// Supabase would happily embed it in the recovery link, sending the
// one-time code to them instead of us. Everywhere else this comes from
// a fixed site URL, falling back to Vercel's own production URL, and
// finally to a hardcoded production URL - never to the request itself.
async function resolveSiteOrigin(): Promise<string> {
  const headerList = await headers();
  const host = headerList.get("host");
  if (host && LOCAL_HOST_RE.test(host)) {
    return `http://${host}`;
  }
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelUrl) return `https://${vercelUrl}`;
  return FALLBACK_SITE_URL;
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

  // Always the same message whether or not that email has an account, and
  // whether or not the send itself failed - some Supabase error responses
  // only happen for an email that's actually registered, so branching the
  // visible message on `error` would let a caller tell which emails exist.
  // A real send failure is only logged server-side instead.
  if (error) {
    console.error("resetPasswordForEmail failed", error);
  }

  redirect(
    withToast(
      "/login",
      "success",
      "If that email has an account, a reset link is on its way.",
    ),
  );
}
