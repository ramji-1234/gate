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

// How long updateGuard's per-guard lock (below) is honored before a second
// request is allowed to reclaim it - long enough for a normal save (one or
// two network round trips) to finish, short enough that a crashed request
// can't lock a guard out for good.
const EMAIL_LOCK_STALE_MS = 30_000;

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

  // Acquire a short-lived per-guard lock and read its current email in the
  // same atomic statement. A plain compare-and-swap on the
  // profiles write isn't enough on its own: two individually-valid edits can
  // each pass it in turn and then each call Auth, and those two Auth calls
  // can still finish in a different order than the profile writes did -
  // this lock is what actually stops a second edit from starting at all
  // until the first one (profile write + Auth call + any compensation) is
  // completely done (CodeRabbit finding on PR #13).
  //
  // This same write also sets email_sync_broken=true, before any of the
  // writes below that could actually desync Auth and profiles. A later
  // failure never needs its own "mark broken" write that could itself fail
  // silently (CodeRabbit finding on PR #13) - the row is already marked
  // broken the moment it becomes possible to break it, and releaseLock
  // below is the only thing that ever clears it, only once this guard's
  // email is confirmed to be back in a consistent state.
  const staleThresholdIso = new Date(Date.now() - EMAIL_LOCK_STALE_MS).toISOString();
  const { data: lockedRows, error: lockError } = await supabase
    .from("profiles")
    .update({ email_change_locked_at: new Date().toISOString(), email_sync_broken: true })
    .eq("id", profileId)
    .eq("estate_id", manager.estate_id)
    .eq("role", "guard")
    .eq("email_sync_broken", false)
    .or(`email_change_locked_at.is.null,email_change_locked_at.lt.${staleThresholdIso}`)
    .select("email");

  if (lockError || !lockedRows || lockedRows.length === 0) {
    const { data: existing } = await supabase
      .from("profiles")
      .select("email_sync_broken")
      .eq("id", profileId)
      .eq("estate_id", manager.estate_id)
      .eq("role", "guard")
      .maybeSingle();

    if (!existing) {
      return { ok: false, message: "That guard could not be found." };
    }
    if (existing.email_sync_broken) {
      return {
        ok: false,
        message:
          "This guard's login email couldn't be kept in sync after an earlier problem and needs fixing directly first. Please contact support.",
      };
    }
    return {
      ok: false,
      message: "Another change to this guard is already being saved. Please wait a moment and try again.",
    };
  }

  const current = { email: lockedRows[0].email as string };
  const emailChanged = newEmail !== current.email.toLowerCase();

  const releaseLock = () =>
    supabase.from("profiles").update({ email_change_locked_at: null, email_sync_broken: false }).eq("id", profileId);

  const { data: updatedRows, error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: fullName, email: newEmail, phone })
    .eq("id", profileId)
    .eq("estate_id", manager.estate_id)
    .eq("role", "guard")
    .select("id");

  if (profileError || !updatedRows || updatedRows.length === 0) {
    await releaseLock();
    return { ok: false, message: "Could not save changes. Please try again." };
  }

  if (!emailChanged) {
    await releaseLock();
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
      .select("id");
    if (revertError || !revertedRows || revertedRows.length === 0) {
      // email_sync_broken is already true from the lock-acquire write above -
      // nothing left to do but report it. Leaving the lock held too, rather
      // than releasing it, is what keeps blocking further edits.
      return {
        ok: false,
        message:
          "Could not update that email, and could not undo the profile change either - this guard's details may now be out of sync. Please contact support.",
      };
    }
    await releaseLock();
    return { ok: false, message: friendlyAdminError(err) };
  }

  const { error: emailError } = await admin.auth.admin.updateUserById(profileId, {
    email: newEmail,
    email_confirm: true,
  });

  if (emailError) {
    // profiles.email already landed on newEmail above - Auth just rejected
    // it, so put profiles back to what Auth still actually requires for
    // login. Nothing else can have touched this guard's email meanwhile -
    // the lock above is still held.
    const { data: revertedRows, error: revertError } = await supabase
      .from("profiles")
      .update({ email: current.email })
      .eq("id", profileId)
      .select("id");

    if (revertError || !revertedRows || revertedRows.length === 0) {
      // email_sync_broken is already true from the lock-acquire write above -
      // nothing left to do but report it. Leaving the lock held too, rather
      // than releasing it, is what keeps blocking further edits.
      return {
        ok: false,
        message:
          "Could not save changes, and could not undo the email change either - this guard's login email may now differ from what's shown here. Please contact support.",
      };
    }

    await releaseLock();
    const message = emailError.message.toLowerCase().includes("already")
      ? "That email is already in use."
      : "Could not update that email. Please try again.";
    return { ok: false, fieldErrors: { email: message } };
  }

  await releaseLock();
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
