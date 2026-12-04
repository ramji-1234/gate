"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";
import {
  createPerson,
  friendlyAdminError,
  removePerson,
  validateCreatePersonInput,
  type CreatePersonFieldErrors,
} from "@/lib/manager-people";

async function requireManager() {
  const { profile } = await requireProfile();
  if (profile.role !== "manager") {
    redirect("/");
  }
  return profile;
}

export type ActionResult = { ok: true } | { ok: false; message: string };

export type AddGuardInput = { fullName: string; email: string; password: string; phone: string };

export type AddGuardResult =
  | { ok: true }
  | { ok: false; fieldErrors?: CreatePersonFieldErrors; message?: string };

export async function addGuard(input: AddGuardInput): Promise<AddGuardResult> {
  const manager = await requireManager();

  const normalized = {
    role: "guard" as const,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
    phone: input.phone.trim(),
    houseId: null,
  };

  const fieldErrors = validateCreatePersonInput(normalized);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  let result;
  try {
    result = await createPerson(manager.estate_id, normalized);
  } catch (err) {
    return { ok: false, message: friendlyAdminError(err) };
  }

  if (!result.ok) {
    return { ok: false, message: result.message };
  }

  revalidatePath("/manager/guards");
  return { ok: true };
}

export type UpdateGuardInput = { fullName: string; email: string; phone: string };
type UpdateGuardFieldErrors = Partial<Record<"fullName" | "email" | "phone", string>>;
export type UpdateGuardResult = { ok: true } | { ok: false; fieldErrors?: UpdateGuardFieldErrors; message?: string };

export async function updateGuard(profileId: string, input: UpdateGuardInput): Promise<UpdateGuardResult> {
  const manager = await requireManager();

  const fullName = input.fullName.trim();
  const newEmail = input.email.trim().toLowerCase();
  const rawPhone = input.phone.trim();

  const fieldErrors: UpdateGuardFieldErrors = {};
  if (!fullName) fieldErrors.fullName = "Enter the guard's name.";
  if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    fieldErrors.email = "Enter a valid email address.";
  }
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) fieldErrors.phone = "Enter a valid phone number.";
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  const supabase = await createClient();

  const { data: current } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", profileId)
    .eq("estate_id", manager.estate_id)
    .eq("role", "guard")
    .maybeSingle();

  if (!current) {
    return { ok: false, message: "That guard could not be found." };
  }

  const emailChanged = newEmail !== current.email.toLowerCase();

  // Gated on the email just read above, so a second edit that started from
  // the same stale page (another manager, or a retried submit) affects zero
  // rows here instead of silently overwriting this one - and never reaches
  // the Auth call below, which is what used to let the two end up out of sync.
  const { data: updatedRows, error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: fullName, email: newEmail, phone })
    .eq("id", profileId)
    .eq("estate_id", manager.estate_id)
    .eq("role", "guard")
    .eq("email", current.email)
    .select("id");

  if (profileError || !updatedRows || updatedRows.length === 0) {
    return {
      ok: false,
      message:
        "Could not save changes - this guard's record may have changed since the page loaded. Please refresh and try again.",
    };
  }

  if (!emailChanged) {
    revalidatePath("/manager/guards");
    return { ok: true };
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (err) {
    const { data: revertedRows, error: revertError } = await supabase
      .from("profiles")
      .update({ email: current.email })
      .eq("id", profileId)
      .eq("email", newEmail)
      .select("id");
    if (revertError || !revertedRows || revertedRows.length === 0) {
      return {
        ok: false,
        message:
          "Could not update that email, and could not undo the profile change either - this guard's details may now be out of sync. Please contact support.",
      };
    }
    return { ok: false, message: friendlyAdminError(err) };
  }

  const { error: emailError } = await admin.auth.admin.updateUserById(profileId, {
    email: newEmail,
    email_confirm: true,
  });

  if (emailError) {
    // profiles.email already landed on newEmail above - Auth just rejected
    // it, so put profiles back to what Auth still actually requires for
    // login. Gated on newEmail so this can't clobber a later edit.
    const { data: revertedRows, error: revertError } = await supabase
      .from("profiles")
      .update({ email: current.email })
      .eq("id", profileId)
      .eq("email", newEmail)
      .select("id");

    if (revertError || !revertedRows || revertedRows.length === 0) {
      return {
        ok: false,
        message:
          "Could not save changes, and could not undo the email change either - this guard's login email may now differ from what's shown here. Please contact support.",
      };
    }

    const message = emailError.message.toLowerCase().includes("already")
      ? "That email is already in use."
      : "Could not update that email. Please try again.";
    return { ok: false, fieldErrors: { email: message } };
  }

  revalidatePath("/manager/guards");
  return { ok: true };
}

export async function removeGuard(profileId: string): Promise<ActionResult> {
  const manager = await requireManager();

  let result;
  try {
    result = await removePerson(profileId, manager.estate_id, "guard");
  } catch (err) {
    return { ok: false, message: friendlyAdminError(err) };
  }

  if (!result.ok) {
    return { ok: false, message: result.message };
  }

  revalidatePath("/manager/guards");
  return { ok: true };
}
