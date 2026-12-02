"use server";

import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { withToast } from "@/lib/toast-redirect";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function uploadAvatar(formData: FormData) {
  const { profile } = await requireProfile();
  const file = formData.get("avatar");

  if (!(file instanceof File) || file.size === 0) {
    redirect(`/settings?error=${encodeURIComponent("Choose a photo first.")}`);
  }
  if (!file.type.startsWith("image/")) {
    redirect(`/settings?error=${encodeURIComponent("Please choose an image file.")}`);
  }
  if (file.size > MAX_AVATAR_BYTES) {
    redirect(`/settings?error=${encodeURIComponent("That image is too large. Please choose one under 2MB.")}`);
  }

  const supabase = await createClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${profile.id}/avatar.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) {
    redirect(`/settings?error=${encodeURIComponent("Could not upload your photo. Please try again.")}`);
  }

  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  // A version query param busts the browser/CDN cache on re-upload, since
  // the storage path itself stays the same each time.
  const avatarUrl = `${data.publicUrl}?v=${Date.now()}`;

  await supabase.from("profiles").update({ avatar_url: avatarUrl }).eq("id", profile.id);

  redirect(withToast("/settings", "success", "Profile photo updated"));
}

export async function removeAvatar() {
  const { profile } = await requireProfile();
  const supabase = await createClient();

  await supabase.storage
    .from("avatars")
    .remove(["jpg", "jpeg", "png", "webp", "gif"].map((ext) => `${profile.id}/avatar.${ext}`));
  await supabase.from("profiles").update({ avatar_url: null }).eq("id", profile.id);

  redirect(withToast("/settings", "success", "Profile photo removed"));
}

export async function changePassword(formData: FormData) {
  const { profile } = await requireProfile();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (password.length < 8) {
    redirect(`/settings?error=${encodeURIComponent("Password must be at least 8 characters.")}`);
  }
  if (password !== confirmPassword) {
    redirect(`/settings?error=${encodeURIComponent("Passwords do not match.")}`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirect(`/settings?error=${encodeURIComponent("Could not update your password. Please try again.")}`);
  }

  if (profile.must_change_password) {
    await supabase.from("profiles").update({ must_change_password: false }).eq("id", profile.id);
  }

  redirect(withToast("/settings", "success", "Password updated"));
}
