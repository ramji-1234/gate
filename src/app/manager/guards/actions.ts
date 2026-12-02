"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { createPerson, friendlyAdminError, removePerson, validateCreatePersonInput } from "@/lib/manager-people";
import { withToast } from "@/lib/toast-redirect";

async function requireManager() {
  const { profile } = await requireProfile();
  if (profile.role !== "manager") {
    redirect("/");
  }
  return profile;
}

export async function addGuard(formData: FormData) {
  const manager = await requireManager();

  const input = {
    role: "guard" as const,
    fullName: String(formData.get("full_name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
    phone: String(formData.get("phone") ?? "").trim(),
    houseId: null,
  };

  const errors = validateCreatePersonInput(input);
  if (errors.length > 0) {
    redirect(`/manager/guards?error=${encodeURIComponent(errors.join(" "))}`);
  }

  let result;
  try {
    result = await createPerson(manager.estate_id, input);
  } catch (err) {
    redirect(`/manager/guards?error=${encodeURIComponent(friendlyAdminError(err))}`);
  }

  if (!result.ok) {
    redirect(`/manager/guards?error=${encodeURIComponent(result.message)}`);
  }

  redirect(withToast("/manager/guards", "success", `${input.fullName} added as a guard`));
}

export async function updateGuard(profileId: string, formData: FormData) {
  const manager = await requireManager();

  const fullName = String(formData.get("full_name") ?? "").trim();
  const rawPhone = String(formData.get("phone") ?? "").trim();

  const errors: string[] = [];
  if (!fullName) errors.push("Enter the guard's name.");
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) errors.push("Enter a valid phone number.");

  if (errors.length > 0) {
    redirect(`/manager/guards?error=${encodeURIComponent(errors.join(" "))}`);
  }

  const supabase = await createClient();
  await supabase
    .from("profiles")
    .update({ full_name: fullName, phone })
    .eq("id", profileId)
    .eq("estate_id", manager.estate_id)
    .eq("role", "guard");

  revalidatePath("/manager/guards");
}

export async function removeGuard(profileId: string) {
  const manager = await requireManager();

  let result;
  try {
    result = await removePerson(profileId, manager.estate_id, "guard");
  } catch (err) {
    redirect(`/manager/guards?error=${encodeURIComponent(friendlyAdminError(err))}`);
  }

  if (!result.ok) {
    redirect(`/manager/guards?error=${encodeURIComponent(result.message)}`);
  }

  revalidatePath("/manager/guards");
}
