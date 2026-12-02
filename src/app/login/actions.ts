"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { withToast } from "@/lib/toast-redirect";
import { closeGuardShift, openGuardShift } from "@/lib/shifts";

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect("/login?error=Please enter your email and password");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${encodeURIComponent("Email or password is not correct")}`);
  }

  const { data: userData } = await supabase.auth.getUser();
  if (userData.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, estate_id")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (profile?.role === "guard") {
      await openGuardShift(profile.estate_id, userData.user.id);
    }
  }

  redirect(withToast("/", "success", "Signed in successfully"));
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

  await supabase.auth.signOut();
  redirect(withToast("/login", "success", "Signed out"));
}
