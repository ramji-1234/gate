"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { withToast } from "@/lib/toast-redirect";
import { closeGuardShift, openGuardShift } from "@/lib/shifts";

const SELECTED_ESTATE_COOKIE = "selected_estate";

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const estateId = String(formData.get("estate_id") ?? "");

  if (!email || !password) {
    redirect("/login?error=Please enter your email and password");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${encodeURIComponent("Email or password is not correct")}`);
  }

  const { data: userData } = await supabase.auth.getUser();
  let role: string | null = null;
  if (userData.user) {
    const first = await supabase
      .from("profiles")
      .select("role, estate_id")
      .eq("id", userData.user.id)
      .maybeSingle();
    let profile = first.data;
    if (first.error) {
      // A transient read error, not "this user has no profile" - worth
      // one retry before giving up, since silently skipping it would
      // skip the guard on-duty tracking below for no real reason.
      const retry = await supabase
        .from("profiles")
        .select("role, estate_id")
        .eq("id", userData.user.id)
        .maybeSingle();
      profile = retry.data;
    }

    if (profile && estateId && profile.estate_id !== estateId) {
      await supabase.auth.signOut();
      redirect(`/login?error=${encodeURIComponent("That account isn't part of the estate you selected.")}`);
    }

    if (profile) {
      role = profile.role;
      if (profile.role === "guard") {
        await openGuardShift(profile.estate_id, userData.user.id);
      }
    }
  }

  if (estateId) {
    const cookieStore = await cookies();
    cookieStore.set(SELECTED_ESTATE_COOKIE, estateId, {
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
      sameSite: "lax",
    });
  }

  // Redirect straight to the role's home page (not "/", which would
  // then redirect again) so the success toast only ever attaches to
  // one URL instead of showing twice across both redirects.
  redirect(role ? withToast(`/${role}`, "success", "Signed in successfully") : "/");
}

export async function signOut() {
  const supabase = await createClient();

  const { data: userData } = await supabase.auth.getUser();
  if (userData.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (profile?.role === "guard") {
      await closeGuardShift(userData.user.id);
    }
  }

  const { error } = await supabase.auth.signOut();
  if (error) {
    redirect(withToast("/login", "error", "Could not sign out. Please try again."));
  }
  redirect(withToast("/login", "success", "Signed out"));
}
