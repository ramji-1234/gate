"use server";

import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";
import { friendlyAdminError } from "@/lib/manager-people";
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

export type UpdateContactFieldErrors = Partial<Record<"email" | "phone", string>>;
export type UpdateContactResult = { ok: true } | { ok: false; fieldErrors?: UpdateContactFieldErrors; message?: string };

// Residents can change their own email and phone here. Email is also the
// login credential (Supabase Auth's own email, not just the profiles
// copy), so changing it updates both. We use the admin client to apply it
// immediately rather than Supabase's double-confirmation email-change
// flow, to keep this simple - there's no "check your new inbox" step.
export async function updateContactInfo(input: { email: string; phone: string }): Promise<UpdateContactResult> {
  const { profile, email: currentEmail } = await requireProfile();

  if (profile.role !== "resident") {
    return { ok: false, message: "Only residents can change their contact details here." };
  }

  const newEmail = input.email.trim().toLowerCase();
  const rawPhone = input.phone.trim();

  const fieldErrors: UpdateContactFieldErrors = {};
  if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    fieldErrors.email = "Enter a valid email address.";
  }
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) {
    fieldErrors.phone = "Enter a valid phone number.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  const supabase = await createClient();

  if (newEmail !== currentEmail.toLowerCase()) {
    let admin;
    try {
      admin = createAdminClient();
    } catch (err) {
      return { ok: false, message: friendlyAdminError(err) };
    }

    const { error: emailError } = await admin.auth.admin.updateUserById(profile.id, {
      email: newEmail,
      email_confirm: true,
    });

    if (emailError) {
      const message = emailError.message.toLowerCase().includes("already")
        ? "That email is already in use."
        : "Could not update your email. Please try again.";
      return { ok: false, fieldErrors: { email: message } };
    }
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ email: newEmail, phone })
    .eq("id", profile.id);

  if (profileError) {
    return { ok: false, message: "Could not save your details. Please try again." };
  }

  return { ok: true };
}

export type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

// Stores the browser's push subscription so a guard letting this
// resident's visitor in (or turning them away) can trigger a notification
// on their device. One row per device - a resident can have more than one.
export async function subscribeToPush(subscription: PushSubscriptionInput): Promise<{ ok: boolean }> {
  const { profile } = await requireProfile();
  const supabase = await createClient();

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      profile_id: profile.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth_key: subscription.keys.auth,
    },
    { onConflict: "endpoint" },
  );

  return { ok: !error };
}

export async function unsubscribeFromPush(endpoint: string): Promise<{ ok: boolean }> {
  const { profile } = await requireProfile();
  const supabase = await createClient();

  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint).eq("profile_id", profile.id);

  return { ok: true };
}
