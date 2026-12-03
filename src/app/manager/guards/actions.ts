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
export type UpdateGuardFieldErrors = Partial<Record<"fullName" | "email" | "phone", string>>;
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
  let admin: ReturnType<typeof createAdminClient> | undefined;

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

  if (newEmail !== current.email.toLowerCase()) {
    try {
      admin = createAdminClient();
    } catch (err) {
      return { ok: false, message: friendlyAdminError(err) };
    }

    const { error: emailError } = await admin.auth.admin.updateUserById(profileId, {
      email: newEmail,
      email_confirm: true,
    });

    if (emailError) {
      const message = emailError.message.toLowerCase().includes("already")
        ? "That email is already in use."
        : "Could not update that email. Please try again.";
      return { ok: false, fieldErrors: { email: message } };
    }
  }

  const { data: updatedRows, error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: fullName, email: newEmail, phone })
    .eq("id", profileId)
    .eq("estate_id", manager.estate_id)
    .eq("role", "guard")
    .select("id");

  // Supabase reports no error when the update matches zero rows (e.g. the
  // guard stopped matching these filters between the lookup above and this
  // write), so an empty result has to be treated as a failure too - not
  // just a non-null error - or this would report success without having
  // changed anything.
  if (profileError || !updatedRows || updatedRows.length === 0) {
    // The auth email already changed above - put it back so the login
    // email and profiles.email don't end up out of sync just because
    // this second write failed.
    if (admin) {
      const { error: rollbackError } = await admin.auth.admin.updateUserById(profileId, {
        email: current.email,
        email_confirm: true,
      });
      if (rollbackError) {
        return {
          ok: false,
          message:
            "Could not save changes, and could not undo the email change either - this guard's login email may now differ from what's shown here. Please contact support.",
        };
      }
    }
    return { ok: false, message: "Could not save changes. Please try again." };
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
